package com.onlinelearning.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class TestSubmitRequest {
    private List<AnswerSubmit> answers;

    @Data
    public static class AnswerSubmit {
        private Long question_id;
        private Long answer_id;
        private String answer_text;
    }
}
