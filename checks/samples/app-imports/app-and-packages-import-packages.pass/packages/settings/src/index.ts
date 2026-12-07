import { createApiClient } from "@repo/api-client";
import { localeFrom } from "./locale-from";

export const locale = localeFrom("en");
export const apiClient = createApiClient();
