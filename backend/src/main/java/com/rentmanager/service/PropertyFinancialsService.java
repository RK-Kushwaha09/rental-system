package com.rentmanager.service;

import com.rentmanager.dto.MaintenanceRecordRequest;
import com.rentmanager.dto.PropertyExpenseRequest;
import com.rentmanager.model.*;
import com.rentmanager.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;

@Service
public class PropertyFinancialsService {
    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2);
    private static final Set<String> PAYMENT_STATUSES = Set.of("PAID", "UNPAID");
    private static final Set<String> MAINTENANCE_CAUSES = Set.of("TENANT", "NORMAL", "OTHER");

    private final MaintenanceRecordRepository maintenanceRepository;
    private final PropertyExpenseRepository expenseRepository;
    private final PropertyRepository propertyRepository;
    private final UserRepository userRepository;
    private final RoomRepository roomRepository;
    private final PaymentRepository paymentRepository;

    public PropertyFinancialsService(
            MaintenanceRecordRepository maintenanceRepository,
            PropertyExpenseRepository expenseRepository,
            PropertyRepository propertyRepository,
            UserRepository userRepository,
            RoomRepository roomRepository,
            PaymentRepository paymentRepository) {
        this.maintenanceRepository = maintenanceRepository;
        this.expenseRepository = expenseRepository;
        this.propertyRepository = propertyRepository;
        this.userRepository = userRepository;
        this.roomRepository = roomRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public List<MaintenanceRecord> getMaintenanceRecords() {
        return getMaintenanceRecords(null);
    }

    @Transactional(readOnly = true)
    public List<MaintenanceRecord> getMaintenanceRecords(Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        return maintenanceRepository.findByPropertyIdOrderByMaintenanceDateDescIdDesc(property.getId());
    }

    @Transactional
    public MaintenanceRecord createMaintenanceRecord(MaintenanceRecordRequest request) {
        return createMaintenanceRecord(request, null);
    }

    @Transactional
    public MaintenanceRecord createMaintenanceRecord(MaintenanceRecordRequest request, Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        MaintenanceRecord record = new MaintenanceRecord();
        applyMaintenanceRequest(record, request, property);
        return maintenanceRepository.save(record);
    }

    @Transactional
    public MaintenanceRecord updateMaintenanceRecord(Long id, MaintenanceRecordRequest request) {
        return updateMaintenanceRecord(id, request, null);
    }

    @Transactional
    public MaintenanceRecord updateMaintenanceRecord(Long id, MaintenanceRecordRequest request, Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        MaintenanceRecord record = maintenanceRepository.findByIdAndPropertyId(id, property.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance record not found"));
        applyMaintenanceRequest(record, request, property);
        return maintenanceRepository.save(record);
    }

    @Transactional
    public void deleteMaintenanceRecord(Long id) {
        deleteMaintenanceRecord(id, null);
    }

    @Transactional
    public void deleteMaintenanceRecord(Long id, Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        MaintenanceRecord record = maintenanceRepository.findByIdAndPropertyId(id, property.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Maintenance record not found"));
        maintenanceRepository.delete(record);
    }

    @Transactional(readOnly = true)
    public List<PropertyExpense> getPropertyExpenses() {
        return getPropertyExpenses(null);
    }

    @Transactional(readOnly = true)
    public List<PropertyExpense> getPropertyExpenses(Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        return expenseRepository.findByPropertyIdOrderByExpenseDateDescIdDesc(property.getId());
    }

    @Transactional
    public PropertyExpense createPropertyExpense(PropertyExpenseRequest request) {
        return createPropertyExpense(request, null);
    }

    @Transactional
    public PropertyExpense createPropertyExpense(PropertyExpenseRequest request, Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        PropertyExpense expense = new PropertyExpense();
        applyExpenseRequest(expense, request, property);
        return expenseRepository.save(expense);
    }

    @Transactional
    public PropertyExpense updatePropertyExpense(Long id, PropertyExpenseRequest request) {
        return updatePropertyExpense(id, request, null);
    }

    @Transactional
    public PropertyExpense updatePropertyExpense(Long id, PropertyExpenseRequest request, Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        PropertyExpense expense = expenseRepository.findByIdAndPropertyId(id, property.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property expense not found"));
        applyExpenseRequest(expense, request, property);
        return expenseRepository.save(expense);
    }

    @Transactional
    public void deletePropertyExpense(Long id) {
        deletePropertyExpense(id, null);
    }

    @Transactional
    public void deletePropertyExpense(Long id, Long propertyId) {
        Property property = getCurrentProperty(propertyId);
        PropertyExpense expense = expenseRepository.findByIdAndPropertyId(id, property.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property expense not found"));
        expenseRepository.delete(expense);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAnalytics(LocalDate requestedFrom, LocalDate requestedTo) {
        return getAnalytics(requestedFrom, requestedTo, null);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getAnalytics(LocalDate requestedFrom, LocalDate requestedTo, Long propertyId) {
        LocalDate to = requestedTo != null ? requestedTo : LocalDate.now();
        LocalDate from = requestedFrom != null ? requestedFrom : YearMonth.from(to.minusMonths(11)).atDay(1);
        if (from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start date must be on or before end date");
        }

        Property property = getCurrentProperty(propertyId);
        List<MaintenanceRecord> maintenanceRecords =
                maintenanceRepository.findByPropertyIdOrderByMaintenanceDateDescIdDesc(property.getId());
        List<PropertyExpense> expenses =
                expenseRepository.findByPropertyIdOrderByExpenseDateDescIdDesc(property.getId());
        List<Payment> payments = paymentRepository.findByPropertyOrderByIdDesc(property);

        BigDecimal collected = ZERO;
        BigDecimal maintenancePaid = ZERO;
        BigDecimal maintenanceUnpaid = ZERO;
        BigDecimal maintenanceIncurred = ZERO;
        BigDecimal otherExpensesPaid = ZERO;
        BigDecimal otherExpensesUnpaid = ZERO;
        BigDecimal otherExpensesIncurred = ZERO;
        Map<YearMonth, Map<String, BigDecimal>> monthly = new TreeMap<>();
        Map<String, Map<String, Object>> roomTotals = new HashMap<>();

        for (YearMonth month = YearMonth.from(from); !month.isAfter(YearMonth.from(to)); month = month.plusMonths(1)) {
            Map<String, BigDecimal> values = new HashMap<>();
            values.put("income", ZERO);
            values.put("maintenance", ZERO);
            values.put("otherExpenses", ZERO);
            monthly.put(month, values);
        }

        for (Payment payment : payments) {
            LocalDate paymentDate = resolvePaymentDate(payment);
            if (!isInPeriod(paymentDate, from, to) || payment.getAmountReceived() == null) continue;
            BigDecimal amount = money(payment.getAmountReceived());
            collected = collected.add(amount);
            addMonthly(monthly, YearMonth.from(paymentDate), "income", amount);
        }

        for (MaintenanceRecord record : maintenanceRecords) {
            BigDecimal amount = money(record.getAmount());
            boolean incurredInPeriod = isInPeriod(record.getMaintenanceDate(), from, to);
            if (incurredInPeriod) maintenanceIncurred = maintenanceIncurred.add(amount);
            if ("PAID".equals(record.getPaymentStatus())) {
                LocalDate paidDate = record.getPaidDate() != null ? record.getPaidDate() : record.getMaintenanceDate();
                if (isInPeriod(paidDate, from, to)) {
                    maintenancePaid = maintenancePaid.add(amount);
                    addMonthly(monthly, YearMonth.from(paidDate), "maintenance", amount);
                }
            } else if (incurredInPeriod) {
                maintenanceUnpaid = maintenanceUnpaid.add(amount);
            }
            if (!incurredInPeriod) continue;

            String roomNumber = record.getRoomNumber();
            Map<String, Object> room = roomTotals.computeIfAbsent(roomNumber, key -> {
                Map<String, Object> values = new HashMap<>();
                values.put("roomNumber", key);
                values.put("total", ZERO);
                values.put("tenantCaused", ZERO);
                values.put("normal", ZERO);
                values.put("other", ZERO);
                values.put("jobs", 0);
                return values;
            });
            room.put("total", ((BigDecimal) room.get("total")).add(amount));
            room.put("jobs", (Integer) room.get("jobs") + 1);
            String causeKey = "TENANT".equals(record.getCause())
                    ? "tenantCaused"
                    : ("NORMAL".equals(record.getCause()) ? "normal" : "other");
            room.put(causeKey, ((BigDecimal) room.get(causeKey)).add(amount));
        }

        for (PropertyExpense expense : expenses) {
            BigDecimal amount = money(expense.getAmount());
            boolean incurredInPeriod = isInPeriod(expense.getExpenseDate(), from, to);
            if (incurredInPeriod) otherExpensesIncurred = otherExpensesIncurred.add(amount);
            if ("PAID".equals(expense.getPaymentStatus())) {
                LocalDate paidDate = expense.getPaidDate() != null ? expense.getPaidDate() : expense.getExpenseDate();
                if (isInPeriod(paidDate, from, to)) {
                    otherExpensesPaid = otherExpensesPaid.add(amount);
                    addMonthly(monthly, YearMonth.from(paidDate), "otherExpenses", amount);
                }
            } else if (incurredInPeriod) {
                otherExpensesUnpaid = otherExpensesUnpaid.add(amount);
            }
        }

        BigDecimal totalExpensesPaid = maintenancePaid.add(otherExpensesPaid);
        BigDecimal netCash = collected.subtract(totalExpensesPaid);
        List<Map<String, Object>> monthlyRows = new ArrayList<>();
        for (Map.Entry<YearMonth, Map<String, BigDecimal>> entry : monthly.entrySet()) {
            BigDecimal monthIncome = entry.getValue().get("income");
            BigDecimal monthMaintenance = entry.getValue().get("maintenance");
            BigDecimal monthOtherExpenses = entry.getValue().get("otherExpenses");
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("month", entry.getKey().toString());
            row.put("income", monthIncome);
            row.put("maintenance", monthMaintenance);
            row.put("otherExpenses", monthOtherExpenses);
            row.put("totalExpenses", monthMaintenance.add(monthOtherExpenses));
            row.put("netCash", monthIncome.subtract(monthMaintenance).subtract(monthOtherExpenses));
            monthlyRows.add(row);
        }

        List<Map<String, Object>> roomRows = new ArrayList<>(roomTotals.values());
        roomRows.sort((left, right) -> ((BigDecimal) right.get("total")).compareTo((BigDecimal) left.get("total")));

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("collectedIncome", collected);
        summary.put("maintenancePaid", maintenancePaid);
        summary.put("maintenanceUnpaid", maintenanceUnpaid);
        summary.put("maintenanceIncurred", maintenanceIncurred);
        summary.put("otherExpensesPaid", otherExpensesPaid);
        summary.put("otherExpensesUnpaid", otherExpensesUnpaid);
        summary.put("otherExpensesIncurred", otherExpensesIncurred);
        summary.put("totalExpensesPaid", totalExpensesPaid);
        summary.put("totalExpensesUnpaid", maintenanceUnpaid.add(otherExpensesUnpaid));
        summary.put("netCashAfterExpenses", netCash);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("propertyName", property.getPropertyName());
        result.put("from", from);
        result.put("to", to);
        result.put("summary", summary);
        result.put("monthly", monthlyRows);
        result.put("maintenanceByRoom", roomRows);
        return result;
    }

    private void applyMaintenanceRequest(
            MaintenanceRecord record, MaintenanceRecordRequest request, Property property) {
        Room room = roomRepository.findByPropertyAndId(property, request.getRoomId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room does not belong to this property"));
        String cause = normalizeCause(request.getCause());
        String status = normalizePaymentStatus(request.getPaymentStatus());
        record.setPropertyId(property.getId());
        record.setRoomId(room.getId());
        record.setRoomNumber(room.getRoomNumber());
        record.setMaintenanceDate(request.getMaintenanceDate());
        record.setCategory(request.getCategory().trim());
        record.setCause(cause);
        record.setDescription(request.getDescription().trim());
        record.setAmount(money(request.getAmount()));
        record.setPaymentStatus(status);
        record.setPaidDate("PAID".equals(status)
                ? (request.getPaidDate() != null ? request.getPaidDate() : request.getMaintenanceDate())
                : null);
    }

    private void applyExpenseRequest(PropertyExpense expense, PropertyExpenseRequest request, Property property) {
        Room room = null;
        if (request.getRoomId() != null) {
            room = roomRepository.findByPropertyAndId(property, request.getRoomId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Room does not belong to this property"));
        }
        String status = normalizePaymentStatus(request.getPaymentStatus());
        expense.setPropertyId(property.getId());
        expense.setRoomId(room != null ? room.getId() : null);
        expense.setRoomNumber(room != null ? room.getRoomNumber() : null);
        expense.setExpenseDate(request.getExpenseDate());
        expense.setCategory(request.getCategory().trim());
        expense.setDescription(request.getDescription().trim());
        expense.setAmount(money(request.getAmount()));
        expense.setPaymentStatus(status);
        expense.setPaidDate("PAID".equals(status)
                ? (request.getPaidDate() != null ? request.getPaidDate() : request.getExpenseDate())
                : null);
    }

    private Property getCurrentProperty(Long propertyId) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        String identifier = authentication.getName();
        User user = userRepository.findByMobile(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .or(() -> userRepository.findByUserId(identifier))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
        if (propertyId != null) {
            return propertyRepository.findByIdAndUser(propertyId, user)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Property not found for owner"));
        }
        return PropertySelection.findForOwner(propertyRepository, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No property found for owner"));
    }

    private String normalizePaymentStatus(String value) {
        String normalized = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
        if (!PAYMENT_STATUSES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Payment status must be PAID or UNPAID");
        }
        return normalized;
    }

    private String normalizeCause(String value) {
        String normalized = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
        if (!MAINTENANCE_CAUSES.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cause must be TENANT, NORMAL, or OTHER");
        }
        return normalized;
    }

    private static BigDecimal money(BigDecimal value) {
        return value == null ? ZERO : value.setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private static BigDecimal money(Double value) {
        return value == null ? ZERO : BigDecimal.valueOf(value).setScale(2, java.math.RoundingMode.HALF_UP);
    }

    private static boolean isInPeriod(LocalDate date, LocalDate from, LocalDate to) {
        return date != null && !date.isBefore(from) && !date.isAfter(to);
    }

    private static void addMonthly(
            Map<YearMonth, Map<String, BigDecimal>> monthly, YearMonth month, String key, BigDecimal amount) {
        Map<String, BigDecimal> values = monthly.get(month);
        if (values != null) values.put(key, values.get(key).add(amount));
    }

    private static LocalDate resolvePaymentDate(Payment payment) {
        String rawDate = payment.getPaymentDate();
        if (rawDate != null && !rawDate.isBlank()) {
            for (DateTimeFormatter formatter : List.of(
                    DateTimeFormatter.ISO_LOCAL_DATE,
                    DateTimeFormatter.ofPattern("dd MMMM yyyy", Locale.ENGLISH),
                    DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH),
                    DateTimeFormatter.ofPattern("dd MMM yyyy", Locale.ENGLISH),
                    DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH),
                    DateTimeFormatter.ofPattern("dd/MM/yyyy", Locale.ENGLISH),
                    DateTimeFormatter.ofPattern("d/M/yyyy", Locale.ENGLISH))) {
                try {
                    return LocalDate.parse(rawDate.trim(), formatter);
                } catch (DateTimeParseException ignored) {
                    // Try the next supported legacy payment-date format.
                }
            }
        }
        LocalDateTime createdAt = payment.getCreatedAt();
        return createdAt != null ? createdAt.toLocalDate() : null;
    }
}
