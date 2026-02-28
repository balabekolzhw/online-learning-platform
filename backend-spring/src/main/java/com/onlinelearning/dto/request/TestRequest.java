package com.onlinelearning.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class TestRequest {
    private Long course_id;
    private Long lesson_id;
    private String title;
    private String description;
    private Integer passing_score;
    private List<QuestionDto> questions;

    @Data
    public static class QuestionDto {
        private String question_text;
        private String question_type;
        private Integer points;
        private Integer order_number;
        private List<AnswerDto> answers;
    }

    @Data
    public static class AnswerDto {
        private String answer_text;
        private Boolean is_correct;
    }
}
