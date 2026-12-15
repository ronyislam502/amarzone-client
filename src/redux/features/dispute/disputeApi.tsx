import { TResponseRedux } from "@/types/global";
import {
  TCreateDisputePayload,
  TDispute,
  TDisputeQueryParams,
  TUpdateDisputeArgs,
} from "@/types/dispute";
import { baseApi } from "@/redux/api/baseApi";

const buildDisputeQueryParams = (query?: TDisputeQueryParams | void) => {
  const params = new URLSearchParams();
  if (!query) return params;

  const searchVal = query.search ?? query.searchTerm;
  if (searchVal) {
    params.append("searchTerm", String(searchVal));
  }
  if (query.sort) {
    params.append("sort", String(query.sort));
  }
  if (query.page !== undefined) {
    params.append("page", String(query.page));
  }
  if (query.limit !== undefined) {
    params.append("limit", String(query.limit));
  }
  if (query.status) {
    params.append("status", String(query.status));
  }

  return params;
};

const disputeApi = baseApi?.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    allDisputes: builder.query<
      { data: TDispute[]; meta: TResponseRedux<TDispute[]>["meta"] },
      TDisputeQueryParams | void
    >({
      query: (query) => ({
        url: "/disputes",
        method: "GET",
        params: buildDisputeQueryParams(query),
      }),
      providesTags: ["dispute"],
      transformResponse: (response: TResponseRedux<TDispute[]>) => ({
        data: response?.data || [],
        meta: response?.meta,
      }),
    }),

    myDisputes: builder.query<
      { data: TDispute[]; meta: TResponseRedux<TDispute[]>["meta"] },
      TDisputeQueryParams | void
    >({
      query: (query) => ({
        url: "/disputes/my-disputes",
        method: "GET",
        params: buildDisputeQueryParams(query),
      }),
      providesTags: ["dispute"],
      transformResponse: (response: TResponseRedux<TDispute[]>) => ({
        data: response?.data || [],
        meta: response?.meta,
      }),
    }),

    createDispute: builder.mutation<
      TResponseRedux<TDispute>,
      TCreateDisputePayload
    >({
      query: (data) => ({
        url: "/disputes/create-dispute",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["dispute", "order", "dashboard"],
    }),

    updateDispute: builder.mutation<
      TResponseRedux<TDispute>,
      TUpdateDisputeArgs
    >({
      query: ({ id, data }) => ({
        url: `/disputes/update/${id}`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["dispute", "order", "dashboard"],
    }),
  }),
});

export const {
  useAllDisputesQuery,
  useMyDisputesQuery,
  useCreateDisputeMutation,
  useUpdateDisputeMutation,
} = disputeApi;
