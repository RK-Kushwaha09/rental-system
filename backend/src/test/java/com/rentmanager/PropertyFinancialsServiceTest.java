package com.rentmanager;

import com.rentmanager.model.*;
import com.rentmanager.repository.*;
import com.rentmanager.service.PropertyFinancialsService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class PropertyFinancialsServiceTest {
    private final MaintenanceRecordRepository maintenanceRepository = mock(MaintenanceRecordRepository.class);
    private final PropertyExpenseRepository expenseRepository = mock(PropertyExpenseRepository.class);
    private final PropertyRepository propertyRepository = mock(PropertyRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final RoomRepository roomRepository = mock(RoomRepository.class);
    private final PaymentRepository paymentRepository = mock(PaymentRepository.class);

    private PropertyFinancialsService service;
    private User owner;
    private Property property;

    @BeforeEach
    void setUp() {
        service = new PropertyFinancialsService(
                maintenanceRepository, expenseRepository, propertyRepository,
                userRepository, roomRepository, paymentRepository);

        owner = new User();
        owner.setMobile("9876543210");
        property = new Property();
        property.setId(42L);
        property.setPropertyName("Test Property");
        property.setUser(owner);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(owner.getMobile(), "test", List.of()));
        when(userRepository.findByMobile(owner.getMobile())).thenReturn(Optional.of(owner));
        when(propertyRepository.findFirstByUserOrderByIdDesc(owner)).thenReturn(Optional.of(property));
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void analyticsCombinesPropertyPaymentsAndPaidExpensesForSelectedPeriod() {
        Payment payment = new Payment();
        payment.setAmountReceived(500.0);
        payment.setPaymentDate("05 March 2026");

        MaintenanceRecord paidMaintenance = maintenance(1L, "101", "TENANT", "PAID", "100.00", "2026-03-05");
        MaintenanceRecord unpaidMaintenance = maintenance(2L, "102", "NORMAL", "UNPAID", "50.00", "2026-03-10");
        PropertyExpense paidExpense = expense(3L, "PAID", "25.00", "2026-03-06");

        when(paymentRepository.findByPropertyOrderByIdDesc(property)).thenReturn(List.of(payment));
        when(maintenanceRepository.findByPropertyIdOrderByMaintenanceDateDescIdDesc(42L))
                .thenReturn(List.of(paidMaintenance, unpaidMaintenance));
        when(expenseRepository.findByPropertyIdOrderByExpenseDateDescIdDesc(42L)).thenReturn(List.of(paidExpense));

        var result = service.getAnalytics(LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 31));
        var summary = (java.util.Map<?, ?>) result.get("summary");

        assertEquals(new BigDecimal("500.00"), summary.get("collectedIncome"));
        assertEquals(new BigDecimal("100.00"), summary.get("maintenancePaid"));
        assertEquals(new BigDecimal("50.00"), summary.get("maintenanceUnpaid"));
        assertEquals(new BigDecimal("25.00"), summary.get("otherExpensesPaid"));
        assertEquals(new BigDecimal("375.00"), summary.get("netCashAfterExpenses"));
        assertEquals("Test Property", result.get("propertyName"));
    }

    @Test
    void maintenanceCreationRejectsRoomsOutsideCurrentProperty() {
        when(roomRepository.findByPropertyAndId(property, 900L)).thenReturn(Optional.empty());

        var request = new com.rentmanager.dto.MaintenanceRecordRequest();
        request.setRoomId(900L);
        request.setMaintenanceDate(LocalDate.of(2026, 3, 1));
        request.setCategory("Plumbing");
        request.setCause("NORMAL");
        request.setDescription("Pipe repair");
        request.setAmount(new BigDecimal("50.00"));
        request.setPaymentStatus("UNPAID");

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> service.createMaintenanceRecord(request));
        assertEquals(HttpStatus.BAD_REQUEST, error.getStatusCode());
        verify(maintenanceRepository, never()).save(any());
    }

    @Test
    void maintenanceRecordsAreScopedToAnOwnedSelectedProperty() {
        Property selectedProperty = new Property();
        selectedProperty.setId(84L);
        selectedProperty.setUser(owner);
        MaintenanceRecord selectedRecord = maintenance(
                3L, "201", "NORMAL", "UNPAID", "45.00", "2026-03-10");
        selectedRecord.setPropertyId(84L);

        when(propertyRepository.findByIdAndUser(84L, owner)).thenReturn(Optional.of(selectedProperty));
        when(maintenanceRepository.findByPropertyIdOrderByMaintenanceDateDescIdDesc(84L))
                .thenReturn(List.of(selectedRecord));

        List<MaintenanceRecord> records = service.getMaintenanceRecords(84L);

        assertEquals(List.of(selectedRecord), records);
        verify(maintenanceRepository).findByPropertyIdOrderByMaintenanceDateDescIdDesc(84L);
        verify(maintenanceRepository, never()).findByPropertyIdOrderByMaintenanceDateDescIdDesc(42L);
    }

    @Test
    void selectingAPropertyOwnedBySomeoneElseIsRejected() {
        when(propertyRepository.findByIdAndUser(900L, owner)).thenReturn(Optional.empty());

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> service.getMaintenanceRecords(900L));

        assertEquals(HttpStatus.NOT_FOUND, error.getStatusCode());
        verify(maintenanceRepository, never()).findByPropertyIdOrderByMaintenanceDateDescIdDesc(anyLong());
    }

    private static MaintenanceRecord maintenance(
            Long id, String roomNumber, String cause, String status, String amount, String date) {
        MaintenanceRecord record = new MaintenanceRecord();
        record.setId(id);
        record.setPropertyId(42L);
        record.setRoomNumber(roomNumber);
        record.setCause(cause);
        record.setPaymentStatus(status);
        record.setAmount(new BigDecimal(amount));
        record.setMaintenanceDate(LocalDate.parse(date));
        record.setPaidDate("PAID".equals(status) ? LocalDate.parse(date) : null);
        return record;
    }

    private static PropertyExpense expense(Long id, String status, String amount, String date) {
        PropertyExpense expense = new PropertyExpense();
        expense.setId(id);
        expense.setPropertyId(42L);
        expense.setPaymentStatus(status);
        expense.setAmount(new BigDecimal(amount));
        expense.setExpenseDate(LocalDate.parse(date));
        expense.setPaidDate("PAID".equals(status) ? LocalDate.parse(date) : null);
        return expense;
    }
}
