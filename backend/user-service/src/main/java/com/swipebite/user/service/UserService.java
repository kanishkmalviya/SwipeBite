
package com.swipebite.user.service;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.swipebite.user.entity.User;
import com.swipebite.user.exception.DuplicateResourceException;
import com.swipebite.user.repository.UserRepository;


@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User registerUser(User user) {

        // Validate email and mobile uniqueness **within the same role**
        String role = user.getRole() != null ? user.getRole() : "CUSTOMER"; // default role for generic registration

        if (userRepository.existsByEmailAndRole(user.getEmail(), role)) {
            throw new com.swipebite.user.exception.DuplicateResourceException("Email already exists");
        }

        if (userRepository.existsByMobileNumberAndRole(user.getMobileNumber(), role)) {
            throw new com.swipebite.user.exception.DuplicateResourceException("Mobile number already exists");
        }

        return userRepository.save(user);
    }
    
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    public User updateUser(Long id, User updatedUser) {

        User existingUser = getUserById(id);
        String role = existingUser.getRole() != null ? existingUser.getRole() : "CUSTOMER";

        if (!existingUser.getEmail().equals(updatedUser.getEmail())
                && userRepository.existsByEmailAndRole(updatedUser.getEmail(), role)) {
            throw new DuplicateResourceException("Email already registered");
        }

        if (!existingUser.getMobileNumber().equals(updatedUser.getMobileNumber())
                && userRepository.existsByMobileNumberAndRole(updatedUser.getMobileNumber(), role)) {
            throw new DuplicateResourceException("Mobile number already registered");
        }

        existingUser.setName(updatedUser.getName());
        existingUser.setEmail(updatedUser.getEmail());
        existingUser.setMobileNumber(updatedUser.getMobileNumber());

        return userRepository.save(existingUser);
    }
    
    
    @Transactional
    public void deleteUser(Long id) {

        User user = getUserById(id);

        userRepository.delete(user);
    }
}
