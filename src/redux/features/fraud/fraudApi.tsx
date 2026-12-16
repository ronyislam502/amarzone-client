import { TResponseRedux } from "@/types/global";
import {
    TFraud,
    TFraudQueryParams,
    TUpdateFraudStatusArgs,
} from "@/types/fraud";
import { baseApi } from "@/redux/api/baseApi";

const buildFraudQueryParams = (query?: TFraudQueryParams | void) => {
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

const fraudApi = baseApi?.injectEndpoints({
    overrideExisting: true,
    endpoints: (builder) => ({
        allFraudAlerts: builder.query<
            { data: TFraud[]; meta: TResponseRedux<TFraud[]>["meta"] },
            TFraudQueryParams | void
        >({
            query: (query) => ({
                url: "/frauds",
                method: "GET",
                params: buildFraudQueryParams(query),
            }),
            providesTags: ["fraud"],
            transformResponse: (response: TResponseRedux<TFraud[]>) => ({
                data: response?.data || [],
                meta: response?.meta,
            }),
        }),

        fraudAlertsByUser: builder.query<
            { data: TFraud[] },
            string
        >({
            query: (userId) => ({
                url: `/frauds/user/${userId}`,
                method: "GET",
            }),
            providesTags: ["fraud"],
            transformResponse: (response: TResponseRedux<TFraud[]>) => ({
                data: response?.data || [],
            }),
        }),

        updateFraudStatus: builder.mutation<
            TResponseRedux<TFraud>,
            TUpdateFraudStatusArgs
        >({
            query: ({ id, data }) => ({
                url: `/frauds/${id}/status`,
                method: "PATCH",
                body: data,
            }),
            invalidatesTags: ["fraud", "dashboard"],
        }),
    }),
});

export const {
    useAllFraudAlertsQuery,
    useFraudAlertsByUserQuery,
    useUpdateFraudStatusMutation,
} = fraudApi;
