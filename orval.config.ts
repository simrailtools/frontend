// @ts-expect-error
// biome-ignore lint/correctness/noNodejsModules: this file is not for the client side
import process from "node:process";
import { defineConfig } from "orval";

const baseUrl = process.env.API_BASE_URL ?? "https://apis.simrail.tools";
const specInput = process.env.API_SPEC ?? `${baseUrl}/docs/sit-api.yaml`;

export default defineConfig({
  sit: {
    input: {
      target: specInput,
    },
    output: {
      mode: "split",
      clean: true,
      client: "react-query",
      httpClient: "fetch",
      target: "./src/api/rest/endpoints.ts",
      schemas: {
        type: "zod",
        path: "./src/api/rest/model",
      },
      indexFiles: true,
      override: {
        mutator: {
          name: "httpRequest",
          path: "./src/api/http.ts",
        },
        includeSchemaInArguments: true,
        fetch: {
          arrayFormat: "repeat",
          runtimeValidation: true,
          includeHttpResponseReturnType: false,
        },
        query: {
          version: 5,
          signal: true,
          useQuery: true,
          useInfinite: false,
          shouldExportKeys: true,
        },
        operations: {
          searchJourneys: {
            query: {
              useQuery: true,
              useInfinite: true,
              useInfiniteQueryParam: "cursor",
            },
          },
        },
      },
    },
  },
});
