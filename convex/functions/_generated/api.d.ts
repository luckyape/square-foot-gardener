/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as areas from "../areas.js";
import type * as beds from "../beds.js";
import type * as cellLogs from "../cellLogs.js";
import type * as cropTargets from "../cropTargets.js";
import type * as crops from "../crops.js";
import type * as demo from "../demo.js";
import type * as gardens from "../gardens.js";
import type * as migrations from "../migrations.js";
import type * as placements from "../placements.js";
import type * as planner from "../planner.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  areas: typeof areas;
  beds: typeof beds;
  cellLogs: typeof cellLogs;
  cropTargets: typeof cropTargets;
  crops: typeof crops;
  demo: typeof demo;
  gardens: typeof gardens;
  migrations: typeof migrations;
  placements: typeof placements;
  planner: typeof planner;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
