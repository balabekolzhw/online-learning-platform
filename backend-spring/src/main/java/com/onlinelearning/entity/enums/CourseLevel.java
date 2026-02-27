package com.onlinelearning.entity.enums;

import com.fasterxml.jackson.annotation.JsonValue;

public enum CourseLevel {
    BEGINNER("beginner"),
    INTERMEDIATE("intermediate"),
    ADVANCED("advanced");

    private final String value;

    CourseLevel(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    public static CourseLevel fromValue(String value) {
        for (CourseLevel level : values()) {
            if (level.value.equalsIgnoreCase(value)) {
                return level;
            }
        }
        return BEGINNER;
    }
}
