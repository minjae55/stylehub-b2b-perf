import {createBrowserRouter, redirect} from "react-router";

import {Root} from "./Root";
import {ProtectedLayout} from "./ProtectedLayout";
import {RouteErrorBoundary, RouteRecoveryLayout} from "./RouteErrorBoundary";
import {Home} from "@/pages/Home";

import {AuthLayout} from "@/pages/auth/layout";
import {Login} from "@/pages/auth/Login";
import {NotFound} from "./NotFound";

export const router = createBrowserRouter([{
    Component: RouteRecoveryLayout,
    ErrorBoundary: RouteErrorBoundary,
    // 주소로 바로 들어온 페이지의 코드를 불러오는 짧은 동안은 빈 화면을 둔다(React Router 경고 방지)
    HydrateFallback: () => null,
    children: [
    ...(import.meta.env.DEV
        ? [
            {
                path: "/preview",
                Component: Root,
                children: [
                    {index: true, Component: Home},
                    {path: "products", lazy: async () => ({ Component: (await import("@/pages/product/AllProducts")).AllProducts })},
                    {path: "cart", lazy: async () => ({ Component: (await import("@/pages/order/Cart")).Cart })},
                    {path: "orders", lazy: async () => ({ Component: (await import("@/pages/order/OrderHistoryDesignPreview")).OrderHistoryDesignPreview })},
                    {path: "orders-existing", lazy: async () => ({ Component: (await import("@/pages/order/Orders")).Orders })},
                ],
            },
            {path: "/preview/auth", Component: Login},
            {path: "dev-login", lazy: async () => ({Component: (await import("@/pages/auth/DevLogin")).DevLogin})},
        ]
        : []),
    {
        path: "auth",
        Component: AuthLayout,
        children: [
            {index: true, Component: Login},
            {path: "register", lazy: async () => ({ Component: (await import("@/pages/auth/register/RegisterTypeSelect")).RegisterTypeSelect })},
            {path: "register/:role/:memberType", lazy: async () => ({ Component: (await import("@/pages/auth/register/Register")).Register })},
            {path: "register/success", lazy: async () => ({ Component: (await import("@/pages/auth/register/Success")).RegisterSuccess })},
            {path: "find-id", lazy: async () => ({ Component: (await import("@/pages/auth/FindId")).FindId })},
            {path: "find-pw", lazy: async () => ({ Component: (await import("@/pages/auth/FindPw")).FindPw })},
        ],
    },
    {path: "help", lazy: async () => ({ Component: (await import("@/pages/support/GuestSupport")).GuestSupport })},
    {
        Component: ProtectedLayout,
        children: [
            {
                path: "/",
                Component: Root,
                children: [
                    {index: true, Component: Home, handle: {eagerHome: true}},

                    {path: "support", lazy: async () => ({ Component: (await import("@/pages/support/Support")).Support })},
                    {path: "support/inquiry", lazy: async () => ({ Component: (await import("@/pages/support/Inquiry")).Inquiry })},

                    {path: "restricted-businesses", lazy: async () => ({ Component: (await import("@/pages/policy/RestrictedBusinessTypes")).RestrictedBusinessTypes })},
                    {path: "supplier-register", lazy: async () => ({ Component: (await import("@/pages/company/SupplierRegister")).SupplierRegister })},
                    {path: "suppliers", lazy: async () => ({ Component: (await import("@/pages/supplier/SupplierDirectory")).SupplierDirectory })},
                    {path: "suppliers/:brandId", lazy: async () => ({ Component: (await import("@/pages/supplier/SupplierDirectory")).SupplierDirectory })},
                    {path: "mypage", lazy: async () => ({ Component: (await import("@/pages/user/MyPage")).MyPage })},
                    {path: "settings", lazy: async () => ({ Component: (await import("@/pages/company/CompanySettings")).CompanySettings }), handle: {role: "PRESIDENT"}},
                    {path: "partner", lazy: async () => ({ Component: (await import("@/pages/policy/PartnerPlan")).PartnerPlan })},

                    // Order Flow
                    {path: "cart", lazy: async () => ({ Component: (await import("@/pages/order/Cart")).Cart })},
                    {path: "checkout", lazy: async () => ({ Component: (await import("@/pages/order/Checkout")).Checkout })},

                    // Trade Flow
                    {path: "negotiations", lazy: async () => ({ Component: (await import("@/pages/trade/Negotiations")).Negotiations })},
                    {path: "orders/:orderId/disputes", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},

                    // Toss Payments
                    {path: "payment/success", lazy: async () => ({ Component: (await import("@/pages/tosspayment/PaymentSuccessPage")).default })},
                    {path: "payment/fail", lazy: async () => ({ Component: (await import("@/pages/tosspayment/PaymentFailPage")).default })},
                    {path: "payment/ordersuccess", lazy: async () => ({ Component: (await import("@/pages/tosspayment/OrderCompletePage")).default })},
                ],
            },
            {
                path: "admin",
                lazy: async () => ({ Component: (await import("@/pages/admin/Admin")).AdminLayout }),
                handle: {role: "ADMIN"},
                children: [
                    {index: true, lazy: async () => ({ Component: (await import("@/pages/admin/Admin")).Admin })},
                    {path: "dashboard", lazy: async () => ({ Component: (await import("@/pages/admin/AdminDashboard")).AdminDashboard })},
                    {path: "sourcing-requests", lazy: async () => ({ Component: (await import("@/pages/admin/AdminSourcingRequests")).AdminSourcingRequests })},
                    {path: "users", lazy: async () => ({ Component: (await import("@/pages/admin/AdminUsers")).AdminUsers })},
                    {path: "analytics", lazy: async () => ({ Component: (await import("@/pages/admin/AdminAnalytics")).AdminAnalytics })},
                    {path: "shipping-quotes", lazy: async () => ({ Component: (await import("@/pages/admin/AdminShippingQuotes")).AdminShippingQuotes })},
                    {path: "search", lazy: async () => ({ Component: (await import("@/pages/admin/SearchPage")).SearchPage })},
                    {path: "settlements", lazy: async () => ({ Component: (await import("@/pages/admin/Settlements")).default })},
                    {path: "adminsupport", lazy: async () => ({ Component: (await import("@/pages/admin/AdminSupport")).default })},
                ],
            },
            {
                path: "buyer",
                Component: Root,
                handle: {roles: ["BUYER", "BOTH"]},
                children: [
                    {index: true, lazy: async () => ({ Component: (await import("@/pages/buyer/BuyerDashboard")).BuyerDashboard })},
                    {path: "orders", lazy: async () => ({ Component: (await import("@/pages/order/Orders")).Orders })},
                    {path: "orders/disputes", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},
                    {path: "orders/disputes/:disputeId", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},
                    {path: "orders/:id", lazy: async () => ({ Component: (await import("@/pages/order/OrderDetail")).OrderDetail })},
                    {path: "quotes", lazy: async () => ({ Component: (await import("@/pages/quote/BuyerQuoteList")).default })},
                    {path: "quotes/:quoteId", lazy: async () => ({ Component: (await import("@/pages/quote/QuoteDetailWrappers")).QuoteDetailBuyer })},
                    {path: "sourcing-request", lazy: async () => ({ Component: (await import("@/pages/sourcing/SourcingRequest")).SourcingRequest })},
                    {path: "contracts/:contractId/sign", lazy: async () => ({ Component: (await import("@/pages/contract/BuyerContractSign")).BuyerContractSign })},
                    {path: "contracts", lazy: async () => ({ Component: (await import("@/pages/contract/BuyerContractList")).BuyerContractList })},
                    {path: "shipping-quotes", lazy: async () => ({ Component: (await import("@/pages/buyer/BuyerShippingQuotes")).BuyerShippingQuotes })},
                    {path: "my-sourcing", lazy: async () => ({ Component: (await import("@/pages/sourcing/BuyerSourcingList")).BuyerSourcingList })},
                    {path: "sourcing-detail/:requestId", lazy: async () => ({ Component: (await import("@/pages/sourcing/BuyerSourcingDetail")).BuyerSourcingDetail })},
//                     {path: "disputes", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},
//                     {path: "disputes/:disputeId", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},

                ],
            },
            {
                path: "seller",
                Component: Root,
                handle: {roles: ["SELLER", "BOTH"]},
                children: [
                    {index: true, lazy: async () => ({ Component: (await import("@/pages/seller/SellerDashboard")).SellerDashboard })},
                    {path: "products/new", lazy: async () => ({ Component: (await import("@/pages/product/SellerProductRegister")).SellerProductRegister })},
                    {path: "products/edit/:id", lazy: async () => ({ Component: (await import("@/pages/product/SellerProductRegister")).SellerProductRegister })}, //수정페이지
                    {path: "products", lazy: async () => ({ Component: (await import("@/pages/seller/SellerProductManage")).SellerProductManage })},
                    {path: "sourcing-requests", lazy: async () => ({ Component: (await import("@/pages/sourcing/SellerRequestList")).SellerRequestList })},
                    {path: "orders", lazy: async () => ({ Component: (await import("@/pages/seller/SellerOrders")).SellerOrders })},
                    {path: "orders/:id", lazy: async () => ({ Component: (await import("@/pages/seller/SellerOrderDetail")).SellerOrderDetail })},
                    {path: "sourcing/:requestId/quote", lazy: async () => ({ Component: (await import("@/pages/quote/SellerQuoteWrite")).SellerQuoteWrite })},
                    {path: "contracts/new/:quoteId", lazy: async () => ({ Component: (await import("@/pages/contract/SellerContractCreate")).SellerContractCreate })},
                    {path: "contracts/quotes/:quoteId", lazy: async () => ({ Component: (await import("@/pages/contract/SellerContractSign")).SellerContractSign })},
                    {path: "quotes", lazy: async () => ({ Component: (await import("@/pages/quote/SellerQuoteList")).SellerQuoteList })},
                    {path: "quotes/:quoteId", lazy: async () => ({ Component: (await import("@/pages/quote/QuoteDetailWrappers")).QuoteDetailSeller })},
                    {path: "sourcing-detail/:requestId", lazy: async () => ({ Component: (await import("@/pages/sourcing/SellerSourcingDetail")).SellerSourcingDetail })},
                    {path: "disputes", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},
                    {path: "disputes/:disputeId", lazy: async () => ({ Component: (await import("@/pages/trade/Disputes")).Disputes })},
                ],
            },
            {
                path: "products",
                Component: Root,
                children: [
                    {index: true, lazy: async () => ({ Component: (await import("@/pages/product/AllProducts")).AllProducts })},
                    // 찜 기능은 노출하지 않는다. 예전 주소로 들어오면 상품 목록으로 보낸다
                    {path: "wishlist", loader: () => redirect("/products")},
                    {path: ":id", lazy: async () => ({ Component: (await import("@/pages/product/ProductDetail")).ProductDetail })},
                ],
            },
        ],
    },
    {path: "*", Component: NotFound},
    ],
}]);
