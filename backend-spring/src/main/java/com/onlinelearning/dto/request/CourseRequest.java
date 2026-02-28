package com.onlinelearning.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class CourseRequest {
    private String title;
    private String description;
    private String category;
    private String thumbnail_url;
    private String level;
    private List<String> tags;
}
