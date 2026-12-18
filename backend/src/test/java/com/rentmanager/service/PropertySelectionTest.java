package com.rentmanager.service;

import com.rentmanager.model.Property;
import com.rentmanager.model.User;
import com.rentmanager.repository.PropertyRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

class PropertySelectionTest {
    private final PropertyRepository propertyRepository = mock(PropertyRepository.class);
    private final User owner = new User();

    @AfterEach
    void clearRequestContext() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void resolvesRequestedPropertyOnlyForAuthenticatedOwner() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setParameter("propertyId", "6");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
        Property selected = new Property();
        when(propertyRepository.findByIdAndUser(6L, owner)).thenReturn(Optional.of(selected));

        assertSame(selected, PropertySelection.findForOwner(propertyRepository, owner).orElseThrow());
        verify(propertyRepository).findByIdAndUser(6L, owner);
        verify(propertyRepository, never()).findFirstByUserOrderByIdDesc(owner);
    }

    @Test
    void rejectsMalformedRequestedPropertyId() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setParameter("propertyId", "not-a-number");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));

        assertThrows(ResponseStatusException.class,
                () -> PropertySelection.findForOwner(propertyRepository, owner));
        verifyNoInteractions(propertyRepository);
    }
}
