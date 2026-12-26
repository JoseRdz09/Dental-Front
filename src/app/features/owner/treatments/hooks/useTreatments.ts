
import { useEffect, useState } from "react";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getTreatments,
  createTreatment,
  updateTreatment,
  deleteTreatment,
} from "../services/treatmentService";

import type {
  CreateTreatmentPayload,
  UpdateTreatmentPayload,
} from "../types/treatment";

export const TREATMENTS_QUERY_KEY = ["treatments"] as const;

export function useTreatments(clinicId: number) {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState({ clinicId, value: "" });
  const [request, setRequest] = useState({ clinicId, page: 1, search: "" });
  const searchTerm = searchInput.clinicId === clinicId ? searchInput.value : "";
  const page = request.clinicId === clinicId ? request.page : 1;
  const search = request.clinicId === clinicId ? request.search : "";
  const isSearching = searchTerm.trim() !== search;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRequest((previous) => previous.clinicId === clinicId && previous.search === searchTerm.trim()
        ? previous
        : { clinicId, page: 1, search: searchTerm.trim() });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [clinicId, searchTerm]);

  const queryKey = [...TREATMENTS_QUERY_KEY, clinicId, page, search];
  const clinicQueryKey = [...TREATMENTS_QUERY_KEY, clinicId];

  // GET treatments
  const {
    data,
    isLoading,
    isFetching,
    isPlaceholderData,
    error,
    refetch,
  } = useQuery({
    queryKey,
    queryFn: ({ signal }) => getTreatments(clinicId, page, search, signal),
    placeholderData: (previous, previousQuery) => previousQuery?.queryKey[1] === clinicId
      ? previous
      : undefined,
    enabled: clinicId > 0,
    staleTime: 5 * 60 * 1000,
  });

  const lastPage = data?.pagination.last_page;
  useEffect(() => {
    if (!isPlaceholderData && lastPage !== undefined && page > lastPage) {
      setRequest({ clinicId, page: lastPage, search });
    }
  }, [clinicId, page, search, lastPage, isPlaceholderData]);

  // CREATE treatment
  const createMutation = useMutation({
    mutationFn: (payload: CreateTreatmentPayload) =>
      createTreatment(clinicId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: clinicQueryKey,
      });
    },
  });

  // UPDATE treatment
  const updateMutation = useMutation({
    mutationFn: ({
      treatmentId,
      payload,
    }: {
      treatmentId: number;
      payload: UpdateTreatmentPayload;
    }) => updateTreatment(clinicId, treatmentId, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: clinicQueryKey,
      });
    },
  });

  // DELETE treatment
  const deleteMutation = useMutation({
    mutationFn: (treatmentId: number) =>
      deleteTreatment(clinicId, treatmentId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: clinicQueryKey,
      });
    },
  });

  return {
    treatments: data?.treatments ?? [],
    pagination: data?.pagination,
    searchTerm,
    setSearchTerm: (value: string) => setSearchInput({ clinicId, value }),
    setPage: (nextPage: number) => setRequest({ clinicId, page: Math.max(1, nextPage), search }),
    isSearching,

    loading: isLoading,
    fetching: isFetching,
    error,

    reloadTreatments: refetch,

    createTreatment: createMutation.mutateAsync,
    updateTreatment: updateMutation.mutateAsync,
    deleteTreatment: deleteMutation.mutateAsync,

    creating: createMutation.isPending,
    updating: updateMutation.isPending,
    deleting: deleteMutation.isPending,
  };
}
