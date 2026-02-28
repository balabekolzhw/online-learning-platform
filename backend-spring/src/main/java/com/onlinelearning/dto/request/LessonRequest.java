package com.onlinelearning.dto.request;

import lombok.Data;

@Data
public class LessonRequest {
    private Long course_id;
    private String title;
    private String content;
    private String video_url;
    private Integer order_number;
    private Integer duration;
}
