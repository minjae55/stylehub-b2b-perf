package kr.remerge.stylehub.domain.tosspayment.controller;

import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelRequest;
import kr.remerge.stylehub.domain.tosspayment.dto.PaymentCancelResponse;
import kr.remerge.stylehub.domain.banktransfer.service.BankTransferCancelService;
import kr.remerge.stylehub.domain.tosspayment.service.PaymentCancelService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/payments")
@RequiredArgsConstructor
public class AdminPaymentCancelController {

    private final PaymentCancelService paymentCancelService;
    private final BankTransferCancelService bankTransferCancelService;

    @PostMapping("/card/{paymentKey}/cancel")
    public ResponseEntity<PaymentCancelResponse> cancelCardPayment(
            @PathVariable String paymentKey,
            @RequestBody PaymentCancelRequest request
    ) {
        PaymentCancelResponse result =
                paymentCancelService.cancelCardPayment(paymentKey, request.cancelReason());
        return ResponseEntity.ok(result);
    }

    @PostMapping("/bank-transfer/{bankTransferPaymentId}/cancel")
    public ResponseEntity<Void> cancelBankTransfer(
            @PathVariable Long bankTransferPaymentId,
            @RequestBody PaymentCancelRequest request
    ) {
        bankTransferCancelService.cancelBankTransfer(bankTransferPaymentId, request.cancelReason());
        return ResponseEntity.ok().build();
    }
}