package com.rentmanager.repository;

import com.rentmanager.model.MaintenanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MaintenanceRecordRepository extends JpaRepository<MaintenanceRecord, Long> {
    List<MaintenanceRecord> findByPropertyIdOrderByMaintenanceDateDescIdDesc(Long propertyId);
    Optional<MaintenanceRecord> findByIdAndPropertyId(Long id, Long propertyId);
}
