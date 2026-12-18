package com.rentmanager.controller;

import com.rentmanager.dto.MaintenanceRecordRequest;
import com.rentmanager.model.MaintenanceRecord;
import com.rentmanager.service.PropertyFinancialsService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/maintenance")
public class MaintenanceController {
    private final PropertyFinancialsService financialsService;

    public MaintenanceController(PropertyFinancialsService financialsService) {
        this.financialsService = financialsService;
    }

    @GetMapping
    public List<MaintenanceRecord> getRecords(@RequestParam(required = false) Long propertyId) {
        return financialsService.getMaintenanceRecords(propertyId);
    }

    @PostMapping
    public ResponseEntity<MaintenanceRecord> create(
            @RequestParam(required = false) Long propertyId,
            @Valid @RequestBody MaintenanceRecordRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(financialsService.createMaintenanceRecord(request, propertyId));
    }

    @PutMapping("/{id}")
    public MaintenanceRecord update(
            @PathVariable Long id,
            @RequestParam(required = false) Long propertyId,
            @Valid @RequestBody MaintenanceRecordRequest request) {
        return financialsService.updateMaintenanceRecord(id, request, propertyId);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id, @RequestParam(required = false) Long propertyId) {
        financialsService.deleteMaintenanceRecord(id, propertyId);
        return ResponseEntity.noContent().build();
    }
}
