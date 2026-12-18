package com.rentmanager.service;

import com.rentmanager.model.Property;
import com.rentmanager.model.User;
import com.rentmanager.repository.PropertyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.Optional;

public final class PropertySelection {
    private PropertySelection() {
    }

    public static Optional<Property> findForOwner(PropertyRepository propertyRepository, User owner) {
        Long propertyId = requestedPropertyId();
        if (propertyId != null) {
            return propertyRepository.findByIdAndUser(propertyId, owner);
        }
        return propertyRepository.findFirstByUserOrderByIdDesc(owner);
    }

    public static Long requestedPropertyId() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            return null;
        }

        String value = attributes.getRequest().getParameter("propertyId");
        if (value == null || value.isBlank()) {
            return null;
        }

        try {
            long propertyId = Long.parseLong(value);
            if (propertyId <= 0) {
                throw new NumberFormatException();
            }
            return propertyId;
        } catch (NumberFormatException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid propertyId");
        }
    }
}
