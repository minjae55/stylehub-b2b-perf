import api from "@/api/axios";
import {
    CompanyBankAccountRequest,
    CompanyBankAccountResponse,
    CompanyBrandRequest,
    CompanyBrandResponse,
    CompanyDetail,
    CompanyMemberResponse,
    InviteMemberRequest,
    UpdateCompanyPayload,
    UpdateMemberRoleRequest,
    UpdateMemberStatusRequest,
} from "./company.types";

// ── 회사 프로필 및 심사 관리 API ──────────────────────────────────────────────

/**
 * 소속 회사 상세 정보 조회
 */
export const getCompanyDetail = (companyId: number): Promise<CompanyDetail> => {
    return api.get<CompanyDetail>(`/company/${companyId}`);
};

/**
 * 회사 정보 변경 및 셀러 권한 심사 신청
 */
export const updateCompanyDetail = (
    companyId: number,
    request: UpdateCompanyPayload
): Promise<void> => {
    return api.patch<void>(`/company/${companyId}`, request);
};

// ── 직원 관리 API ─────────────────────────────────────────────────────────────

/**
 * 소속 회사 직원 목록 조회
 */
export const getCompanyMembers = (companyId: number): Promise<CompanyMemberResponse[]> => {
    return api.get<CompanyMemberResponse[]>(`/company/${companyId}/employees`);
};

/**
 * 직원 이메일 초대
 */
export const inviteMember = async (request: InviteMemberRequest): Promise<void> => {
    await api.post<void>("/company/invite", request);
};

/**
 * 직원 계정 상태 변경 (활성화 / 비활성화)
 */
export const updateMemberStatus = async (
    userId: number,
    request: UpdateMemberStatusRequest
): Promise<void> => {
    await api.patch<void>(`/company/${userId}/status`, request);
};

/**
 * 초대 메일 재발송
 */
export const resendMemberInvite = async (userId: number): Promise<void> => {
    await api.post<void>(`/company/${userId}/resend-invite`);
};
/**
 * 직원의 UserRole 및 BusinessRole 변경
 */
export const updateMemberRole = async (
    userId: number,
    request: UpdateMemberRoleRequest
): Promise<void> => {
    await api.patch<void>(`/company/${userId}/role`, request);
};
// ── 소속 회사 브랜드 API ──────────────────────────────────────────────────────

export const getMyBrands = (): Promise<CompanyBrandResponse[]> =>
    api.get<CompanyBrandResponse[]>("/company/brands");

export const createBrand = (request: CompanyBrandRequest): Promise<CompanyBrandResponse> =>
    api.post<CompanyBrandResponse>("/company/brands", request);

export const updateBrand = (brandId: number, request: CompanyBrandRequest): Promise<CompanyBrandResponse> =>
    api.put<CompanyBrandResponse>(`/company/brands/${brandId}`, request);

export const deleteBrand = async (brandId: number): Promise<void> => {
    await api.delete<void>(`/company/brands/${brandId}`);
};

// ── 소속 회사 정산 계좌 API ───────────────────────────────────────────────────

export const getMyBankAccounts = (): Promise<CompanyBankAccountResponse[]> =>
    api.get<CompanyBankAccountResponse[]>("/company/bank-accounts");

export const createBankAccount = (request: CompanyBankAccountRequest): Promise<CompanyBankAccountResponse> =>
    api.post<CompanyBankAccountResponse>("/company/bank-accounts", request);

export const setDefaultBankAccount = async (bankAccountId: number): Promise<void> => {
    await api.patch<void>(`/company/bank-accounts/${bankAccountId}/default`);
};

export const deleteBankAccount = async (bankAccountId: number): Promise<void> => {
    await api.delete<void>(`/company/bank-accounts/${bankAccountId}`);
};
