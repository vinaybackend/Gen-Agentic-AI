package com.vinay.ai.learning.assistant.controllers;

import com.vinay.ai.learning.assistant.dto.request.AiRequest;
import com.vinay.ai.learning.assistant.dto.request.QuizRequest;
import com.vinay.ai.learning.assistant.dto.request.StudyPlanRequest;
import com.vinay.ai.learning.assistant.dto.response.AiResponse;
import com.vinay.ai.learning.assistant.dto.response.AiStreamEvent;
import com.vinay.ai.learning.assistant.dto.response.QuizResponse;
import com.vinay.ai.learning.assistant.dto.response.StudyPlan;
import com.vinay.ai.learning.assistant.service.TutorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/v1/tutor")
@RequiredArgsConstructor
@Tag(name = "Tutor", description = "AI tutoring, study planning, and quiz endpoints")
public class TutorController {

    private final TutorService tutorService;

    @PostMapping("/ask")
    @Operation(
            summary = "Ask the AI tutor",
            description = "Submit a tutoring question and receive an AI-generated response.",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "The AI-generated answer",
                            content = @Content(schema = @Schema(implementation = AiResponse.class))),
                    @ApiResponse(responseCode = "400", description = "The request is invalid")
            })
    public ResponseEntity<AiResponse> askFromAi(@RequestBody @Valid AiRequest aiRequest){

        return ResponseEntity.ok(tutorService.askFromAi(aiRequest));

    }

    @PostMapping(value = "/ask/stream",produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(
            summary = "Ask the AI tutor with streaming",
            description = "Submit a tutoring question and receive the response as a stream of server-sent events.",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "A stream of AI response events",
                            content = @Content(
                                    mediaType = MediaType.TEXT_EVENT_STREAM_VALUE,
                                    schema = @Schema(implementation = AiStreamEvent.class))),
                    @ApiResponse(responseCode = "400", description = "The request is invalid")
            })
    public Flux<ServerSentEvent<AiStreamEvent>> askFromAiStreaming(@RequestBody @Valid AiRequest aiRequest){
       return tutorService.askFromAiStreaming(aiRequest);
    }


    @PostMapping("/study-plan")
    @Operation(
            summary = "Create a study plan",
            description = "Generate a personalized study plan from the supplied learning goals and preferences.",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "The generated study plan",
                            content = @Content(schema = @Schema(implementation = StudyPlan.class))),
                    @ApiResponse(responseCode = "400", description = "The request is invalid")
            })
    public ResponseEntity<StudyPlan> studyPlan(@RequestBody @Valid StudyPlanRequest studyPlanRequest){

        var studyPlan = tutorService.prepareStudyPlan(studyPlanRequest);

        return ResponseEntity.ok(studyPlan);
    }

    @PostMapping("/quiz")
    @Operation(
            summary = "Generate a quiz",
            description = "Generate quiz questions based on the supplied topic and learning preferences.",
            responses = {
                    @ApiResponse(
                            responseCode = "200",
                            description = "The generated quiz",
                            content = @Content(schema = @Schema(implementation = QuizResponse.class))),
                    @ApiResponse(responseCode = "400", description = "The request is invalid")
            })
    public ResponseEntity<QuizResponse> askQuiz(@RequestBody @Valid QuizRequest quizRequest){
        var quizResponse = tutorService.askQuiz(quizRequest);
        return ResponseEntity.ok(quizResponse);
    }
}
