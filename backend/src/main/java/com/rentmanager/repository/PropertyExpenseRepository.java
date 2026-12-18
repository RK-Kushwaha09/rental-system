package com.rentmanager.repository;

import com.rentmanager.model.PropertyExpense;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PropertyExpenseRepository extends JpaRepository<PropertyExpense, Long> {
    List<PropertyExpense> findByPropertyIdOrderByExpenseDateDescIdDesc(Long propertyId);
    Optional<PropertyExpense> findByIdAndPropertyId(Long id, Long propertyId);
}
