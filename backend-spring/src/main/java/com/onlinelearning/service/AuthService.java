package com.onlinelearning.service;

import com.onlinelearning.dto.request.LoginRequest;
import com.onlinelearning.dto.request.RegisterRequest;
import com.onlinelearning.dto.response.AuthResponse;
import com.onlinelearning.entity.User;
import com.onlinelearning.entity.enums.Role;
import com.onlinelearning.exception.BadRequestException;
import com.onlinelearning.repository.UserRepository;
import com.onlinelearning.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    public AuthResponse register(RegisterRequest request) {
        log.info("Registration attempt for email: {}", request.getEmail());

        if (userRepository.existsByEmail(request.getEmail())) {
            log.warn("Registration failed: email already exists: {}", request.getEmail());
            throw new BadRequestException("User already exists");
        }

        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFull_name())
                .role(Role.fromValue(request.getRole()))
                .build();

        user = userRepository.save(user);
        String token = jwtTokenProvider.generateToken(user);

        log.info("User registered successfully: email={}, role={}", user.getEmail(), user.getRole());
        return new AuthResponse(token, user);
    }

    public AuthResponse login(LoginRequest request) {
        log.info("Login attempt for email: {}", request.getEmail());

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> {
                    log.warn("Login failed: user not found: {}", request.getEmail());
                    return new BadRequestException("Invalid credentials");
                });

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            log.warn("Login failed: invalid password for email={}", request.getEmail());
            throw new BadRequestException("Invalid credentials");
        }

        String token = jwtTokenProvider.generateToken(user);
        log.info("User logged in successfully: email={}", user.getEmail());
        return new AuthResponse(token, user);
    }
}
