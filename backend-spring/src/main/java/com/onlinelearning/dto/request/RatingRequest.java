package com.onlinelearning.dto.request;

import lombok.Data;

@Data
public class RatingRequest {
    private Integer rating;
    private String review;
}
