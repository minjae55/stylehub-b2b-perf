package kr.remerge.stylehub.domain.order.controller;


import jakarta.validation.Valid;
import kr.remerge.stylehub.domain.order.dto.OrderPageResponse;
import kr.remerge.stylehub.domain.order.dto.seller.OrderShipmentRequest;
import kr.remerge.stylehub.domain.order.dto.seller.SellerOrderCountsResponse;
import kr.remerge.stylehub.domain.order.enumtype.OrderStatus;
import kr.remerge.stylehub.domain.order.dto.seller.SellerOrderDetailResponse;
import kr.remerge.stylehub.domain.order.dto.seller.SellerOrderListResponse;
import kr.remerge.stylehub.domain.order.service.SellerOrderService;
import kr.remerge.stylehub.global.auth.dto.login.AuthUser;
import kr.remerge.stylehub.global.auth.security.LoginUser;
import kr.remerge.stylehub.global.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/seller/orders")
@RequiredArgsConstructor
public class SellerOrderController {

    private final SellerOrderService sellerOrderService;

    @GetMapping
    public ResponseEntity<ApiResponse<OrderPageResponse<SellerOrderListResponse>>> getOrderList(
            @LoginUser AuthUser authUser,
            @RequestParam(required = false) List<OrderStatus> statuses,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        OrderPageResponse<SellerOrderListResponse> orderList = sellerOrderService.getSellerOrderList(
                authUser.userId(),
                statuses == null ? List.of() : statuses,
                keyword == null || keyword.isBlank() ? null : keyword.trim(),
                OrderPaging.latestFirst(page, size)
        );

        return ResponseEntity.ok(ApiResponse.success(orderList));
    }

    @GetMapping("/counts")
    public ResponseEntity<ApiResponse<SellerOrderCountsResponse>> getOrderCounts(@LoginUser AuthUser authUser) {
        return ResponseEntity.ok(ApiResponse.success(sellerOrderService.getSellerOrderCounts(authUser.userId())));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<ApiResponse<SellerOrderDetailResponse>> getOrderDetail(
            @LoginUser AuthUser authUser,
            @PathVariable Integer orderId
    ) {

        SellerOrderDetailResponse responseList =
                sellerOrderService.getSellerOrderDetail(authUser.userId(), orderId);

        return ResponseEntity.ok(ApiResponse.success(responseList));
    }

    @PatchMapping("/items/{orderItemId}/ready")
    public ResponseEntity<ApiResponse<Void>> markReady(
            @LoginUser AuthUser authUser,
            @PathVariable Integer orderItemId
    ) {
        sellerOrderService.markOrderItemReady(
                authUser.userId(),
                orderItemId
        );

        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PatchMapping("/{orderId}/items/ready")
    public ResponseEntity<ApiResponse<Void>> markAllItemsReady(
            @LoginUser AuthUser authUser,
            @PathVariable Integer orderId
    ) {
        sellerOrderService.markAllOrderItemsReady(
                authUser.userId(),
                orderId
        );

        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PatchMapping("/{orderId}/shipment")
    public ResponseEntity<ApiResponse<Void>> registerShipment(
            @LoginUser AuthUser authUser,
            @PathVariable Integer orderId,
            @Valid @RequestBody OrderShipmentRequest request
    ) {

        sellerOrderService.registerShipment(authUser.userId(), orderId, request);

        return ResponseEntity.ok(ApiResponse.success(null));
    }

    // [테스트용] 실제 배송 API 연동 없이 배송완료로 전환한다. 데모/QA 목적.
    @PatchMapping("/{orderId}/delivered/test")
    public ResponseEntity<ApiResponse<Void>> markDeliveredTest(
            @LoginUser AuthUser authUser,
            @PathVariable Integer orderId
    ) {

        sellerOrderService.markDeliveredTest(authUser.userId(), orderId);

        return ResponseEntity.ok(ApiResponse.success(null));
    }

}