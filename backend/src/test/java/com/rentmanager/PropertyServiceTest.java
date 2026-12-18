package com.rentmanager;

import com.rentmanager.model.Property;
import com.rentmanager.model.Room;
import com.rentmanager.model.User;
import com.rentmanager.repository.BillRepository;
import com.rentmanager.repository.PaymentRepository;
import com.rentmanager.repository.PropertyRepository;
import com.rentmanager.repository.RoomRepository;
import com.rentmanager.repository.SubMeterRepository;
import com.rentmanager.repository.TenantRepository;
import com.rentmanager.repository.UserRepository;
import com.rentmanager.service.PropertyService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class PropertyServiceTest {
    private final PropertyRepository propertyRepository = mock(PropertyRepository.class);
    private final RoomRepository roomRepository = mock(RoomRepository.class);
    private final TenantRepository tenantRepository = mock(TenantRepository.class);
    private final SubMeterRepository subMeterRepository = mock(SubMeterRepository.class);
    private final BillRepository billRepository = mock(BillRepository.class);
    private final PaymentRepository paymentRepository = mock(PaymentRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);

    private PropertyService service;
    private User owner;
    private Property property;
    private Room room;

    @BeforeEach
    void setUp() {
        service = new PropertyService(
                propertyRepository, roomRepository, tenantRepository, subMeterRepository,
                billRepository, paymentRepository, userRepository);

        owner = new User();
        owner.setMobile("0000000000");
        property = new Property();
        property.setId(42L);
        property.setUser(owner);
        room = new Room(
                "room-42-105-new", "105", "Ground Fl", "Single",
                "VACANT", 5000.0, false, 9.0, property);
        room.setId(105L);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(owner.getMobile(), "test", List.of()));
        when(userRepository.findByMobile(owner.getMobile())).thenReturn(Optional.of(owner));
        when(propertyRepository.findFirstByUserOrderByIdDesc(owner)).thenReturn(Optional.of(property));
        when(roomRepository.findByPropertyAndRoomNumber(property, "105")).thenReturn(Optional.of(room));
        when(billRepository.findByRoomId(room.getId())).thenReturn(List.of());
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void viewingNewRoom105KeepsMeterAtZeroAndDoesNotCreateHistoricalBills() {
        Map<String, Object> detail = service.getRoomDetail("105");
        Map<?, ?> submeter = (Map<?, ?>) detail.get("submeter");

        assertEquals(0.0, submeter.get("initialReading"));
        assertEquals(0.0, submeter.get("currentReading"));
        assertEquals(List.of(), detail.get("bills"));
        verify(billRepository, never()).save(any());
        verify(subMeterRepository, never()).save(any());
    }

    @Test
    void deletingNumericRoomNumberDoesNotDeleteRoomWhoseDatabaseIdMatches() {
        Room requestedRoom = new Room(
                "room-42-105", "105", "Ground Fl", "Single",
                "VACANT", 5000.0, false, 9.0, property);
        requestedRoom.setId(205L);

        Room idCollision = new Room(
                "room-42-205", "205", "Ground Fl", "Single",
                "VACANT", 6000.0, false, 9.0, property);
        idCollision.setId(105L);

        when(roomRepository.findByPropertyAndRoomNumber(property, "105"))
                .thenReturn(Optional.of(requestedRoom));
        when(roomRepository.findById(105L)).thenReturn(Optional.of(idCollision));
        when(billRepository.findByRoomId(requestedRoom.getId())).thenReturn(List.of());

        Map<String, Object> result = service.deleteRoom("105");

        assertEquals(205L, result.get("deletedRoomId"));
        assertEquals("105", result.get("deletedRoomNumber"));
        verify(roomRepository).delete(requestedRoom);
        verify(roomRepository, never()).delete(idCollision);
    }
}
