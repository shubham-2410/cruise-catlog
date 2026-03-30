import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ExtraChargeable } from "./generated/api.schemas";
import { customFetch } from "./custom-fetch";

// ── Fetch helpers ──────────────────────────────────────────────────────────────

export const getExtraChargeables = async (options?: RequestInit): Promise<ExtraChargeable[]> =>
  customFetch<ExtraChargeable[]>("/api/extra-chargeables", { ...options, method: "GET" });

export const adminGetExtraChargeables = async (token: string, options?: RequestInit): Promise<ExtraChargeable[]> =>
  customFetch<ExtraChargeable[]>("/api/admin/extra-chargeables", {
    ...options,
    method: "GET",
    headers: { "X-Admin-Token": token, ...(options?.headers as Record<string, string> ?? {}) },
  });

export const adminCreateExtraChargeable = async (
  token: string,
  body: Omit<ExtraChargeable, "id">,
  options?: RequestInit,
): Promise<ExtraChargeable> =>
  customFetch<ExtraChargeable>("/api/admin/extra-chargeables", {
    ...options,
    method: "POST",
    headers: { "X-Admin-Token": token, ...(options?.headers as Record<string, string> ?? {}) },
    body: JSON.stringify(body),
  });

export const adminUpdateExtraChargeable = async (
  token: string,
  id: number,
  body: Omit<ExtraChargeable, "id">,
  options?: RequestInit,
): Promise<ExtraChargeable> =>
  customFetch<ExtraChargeable>(`/api/admin/extra-chargeables/${id}`, {
    ...options,
    method: "PUT",
    headers: { "X-Admin-Token": token, ...(options?.headers as Record<string, string> ?? {}) },
    body: JSON.stringify(body),
  });

export const adminDeleteExtraChargeable = async (
  token: string,
  id: number,
  options?: RequestInit,
): Promise<{ success: boolean }> =>
  customFetch<{ success: boolean }>(`/api/admin/extra-chargeables/${id}`, {
    ...options,
    method: "DELETE",
    headers: { "X-Admin-Token": token, ...(options?.headers as Record<string, string> ?? {}) },
  });

// ── Query hooks ────────────────────────────────────────────────────────────────

export function useGetExtraChargeables() {
  return useQuery({
    queryKey: ["/api/extra-chargeables"],
    queryFn: ({ signal }) => getExtraChargeables({ signal }),
  });
}

export function useAdminGetExtraChargeables(token?: string) {
  return useQuery({
    queryKey: ["/api/admin/extra-chargeables", token],
    queryFn: ({ signal }) => token ? adminGetExtraChargeables(token, { signal }) : getExtraChargeables({ signal }),
    enabled: !!token,
  });
}

export function useAdminCreateExtraChargeable(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<ExtraChargeable, "id">) => adminCreateExtraChargeable(token, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/extra-chargeables", token] });
      qc.invalidateQueries({ queryKey: ["/api/extra-chargeables"] });
    },
  });
}

export function useAdminUpdateExtraChargeable(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: Omit<ExtraChargeable, "id"> }) =>
      adminUpdateExtraChargeable(token, id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/extra-chargeables", token] });
      qc.invalidateQueries({ queryKey: ["/api/extra-chargeables"] });
    },
  });
}

export function useAdminDeleteExtraChargeable(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => adminDeleteExtraChargeable(token, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/extra-chargeables", token] });
      qc.invalidateQueries({ queryKey: ["/api/extra-chargeables"] });
    },
  });
}
