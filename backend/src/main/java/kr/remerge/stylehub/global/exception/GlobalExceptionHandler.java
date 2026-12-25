package kr.remerge.stylehub.global.exception;

import org.apache.catalina.connector.ClientAbortException;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import kr.remerge.stylehub.domain.order.checkout.dto.CheckoutValidationErrorResponse;
import kr.remerge.stylehub.domain.order.checkout.exception.CheckoutValidationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import kr.remerge.stylehub.global.response.ApiResponse;

import java.util.HashMap;
import java.util.Map;

/*
───────────────────────────────────────────
흐름 정리
───────────────────────────────────────────
Service
    → throw new BusinessException(ErrorCode.USER_NOT_FOUND)
        → GlobalExceptionHandler.handleBusinessException()
            → ApiResponse.fail(errorCode)
                → 404 { success: false, code: "USER_NOT_FOUND", message: "유저를 찾을 수 없습니다." }
*/

// 전역 예외 처리 클래스
// @RestControllerAdvice : 모든 Controller에서 발생하는 예외를 여기서 한 번에 처리
// @Slf4j : 로그 출력용
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // ───────────────────────────────────────────
    // 비즈니스 예외 처리
    // ───────────────────────────────────────────

    // Service에서 throw new BusinessException(ErrorCode.XXX) 하면 여기서 처리
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<Void>> handleBusinessException(BusinessException e) {
        ErrorCode errorCode = e.getErrorCode();

        // WARN 레벨로 로그 출력 (비즈니스 예외는 서버 오류가 아님)
        log.warn("[BusinessException] {} : {}", errorCode.name(), errorCode.getMessage());

        return ResponseEntity
                .status(errorCode.getHttpStatus())
                .body(ApiResponse.fail(errorCode));
    }

    @ExceptionHandler(CheckoutValidationException.class)
    public ResponseEntity<ApiResponse<CheckoutValidationErrorResponse>> handleCheckoutValidationException(
            CheckoutValidationException e
    ) {
        ErrorCode errorCode = e.getErrorCode();

        log.warn("[CheckoutValidationException] {} : {}", errorCode.name(), errorCode.getMessage());

        return ResponseEntity
                .status(errorCode.getHttpStatus())
                .body(ApiResponse.fail(errorCode, e.getResponse()));
    }

    // ───────────────────────────────────────────
    // @Valid 유효성 검사 실패 처리
    // ───────────────────────────────────────────

    // RequestDTO에 @Valid 붙였을 때 검증 실패하면 여기서 처리
    // ex) @NotBlank, @Size, @Email 등
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, String>>> handleValidationException(
            MethodArgumentNotValidException e) {

        // 어떤 필드가 왜 실패했는지 모아서 반환
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError fieldError : e.getBindingResult().getFieldErrors()) {
            fieldErrors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }

        log.warn("[ValidationException] {}", fieldErrors);

        return ResponseEntity
                .status(ErrorCode.INVALID_INPUT.getHttpStatus())
                .body(ApiResponse.fail(ErrorCode.INVALID_INPUT, fieldErrors));
    }

    // 본문이 비었거나 JSON 형식이 아니면 클라이언트 잘못이므로 400
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotReadable(HttpMessageNotReadableException e) {
        log.warn("[NotReadable] {}", e.getMostSpecificCause().getMessage());

        return ResponseEntity
                .status(ErrorCode.INVALID_INPUT.getHttpStatus())
                .body(ApiResponse.fail(ErrorCode.INVALID_INPUT));
    }

    // 필수 쿼리 파라미터가 없거나(?type 누락) 형식이 맞지 않으면(?type=XYZ) 클라이언트 잘못이므로 400
    @ExceptionHandler({MissingServletRequestParameterException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ApiResponse<Void>> handleBadParameter(Exception e) {
        log.warn("[BadParameter] {}", e.getMessage());

        return ResponseEntity
                .status(ErrorCode.INVALID_INPUT.getHttpStatus())
                .body(ApiResponse.fail(ErrorCode.INVALID_INPUT));
    }

    // ───────────────────────────────────────────
    // 그 외 예상치 못한 예외 처리
    // ───────────────────────────────────────────

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNoResourceFound(NoResourceFoundException e) {
        log.warn("[NoResourceFound] {}", e.getResourcePath());

        return ResponseEntity
                .status(ErrorCode.NOT_FOUND.getHttpStatus())
                .body(ApiResponse.fail(ErrorCode.NOT_FOUND));
    }

    // 주소는 있지만 그 메서드를 받지 않으면(POST 전용 주소에 GET 등) 클라이언트 잘못이므로 405
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotSupported(HttpRequestMethodNotSupportedException e) {
        log.warn("[MethodNotSupported] {}", e.getMessage());

        return ResponseEntity
                .status(ErrorCode.METHOD_NOT_ALLOWED.getHttpStatus())
                .body(ApiResponse.fail(ErrorCode.METHOD_NOT_ALLOWED));
    }

    // 클라이언트가 먼저 연결을 끊은 경우(새로고침·탭 닫기로 알림 구독이 끊김 등). 응답을 쓸 수 없으니 기록만 하고 끝낸다
    @ExceptionHandler({AsyncRequestNotUsableException.class, ClientAbortException.class})
    public void handleClientDisconnected(Exception e) {
        log.debug("[ClientDisconnected] {}", e.getMessage());
    }

    // ───────────────────────────────────────────

    // 위에서 잡지 못한 모든 예외는 여기서 처리
    // 500 에러로 반환, ERROR 레벨로 로그 출력
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleException(Exception e) {
        log.error("[Exception] 예상치 못한 오류 발생", e);

        return ResponseEntity
                .status(ErrorCode.INTERNAL_SERVER_ERROR.getHttpStatus())
                .body(ApiResponse.fail(ErrorCode.INTERNAL_SERVER_ERROR));
    }
}
