package com.rentmanager.controller;

import com.rentmanager.dto.PropertyExpenseRequest;
import com.rentmanager.model.PropertyExpense;
import com.rentmanager.service.PropertyFinancialsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/property-expenses")
public class PropertyExpenseController {
    private final PropertyFinancialsService financialsService;

    public PropertyExpenseController(PropertyFinancialsService financialsService) {
        this.financialsService = financialsService;
    }

    @GetMapping
    public List<PropertyExpense> getExpenses(@RequestParam(required = false) Long propertyId) {
        return financialsService.getPropertyExpenses(propertyId);
    }

    @PostMapping
    public ResponseEntity<PropertyExpense> create(
            @RequestParam(required = false) Long propertyId,
            @Valid @RequestBody PropertyExpenseRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(financialsService.createPropertyExpense(request, propertyId));
    }

    @PutMapping("/{id}")
    public PropertyExpense update(
            @PathVariable Long id,
            @RequestParam(required = false) Long propertyId,
            @Valid @RequestBody PropertyExpenseRequest request) {
        return financialsService.updatePropertyExpense(id, request, propertyId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id, @RequestParam(required = false) Long propertyId) {
        financialsService.deletePropertyExpense(id, propertyId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/analytics")
    public Map<String, Object> getAnalytics(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) Long propertyId) {
        return financialsService.getAnalytics(from, to, propertyId);
    }
}
