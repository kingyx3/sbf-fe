import { deriveAccess } from "./accessModel";
const catalog = [{name:"Jul2025",preOrder:false},{name:"Feb2026",preOrder:false},{name:"Feb2027",preOrder:true}];
test("unpaid users can see offers without having dashboard access", () => {
  expect(deriveAccess(catalog, [])).toMatchObject({hasAccess:false, accessibleCodes:[], availableDashboards:catalog});
});
test("pre-order only access is recorded without exposing unreleased data", () => {
  expect(deriveAccess(catalog, ["Feb2027"])).toMatchObject({hasAccess:true, accessibleCodes:[], pendingCodes:["Feb2027"], availableDashboards:catalog.slice(0,2)});
});
test("unlimited access includes only released dashboards, newest first, without upsell", () => {
  expect(deriveAccess(catalog, ["Unlimited"])).toMatchObject({unlimited:true, accessibleCodes:["Feb2026","Jul2025"], availableDashboards:[]});
});
test("bundle excludes pre-orders and removing access clears prior dashboard codes", () => {
  expect(deriveAccess(catalog, ["Feb2026","Feb2027"]).accessibleCodes).toEqual(["Feb2026"]);
  expect(deriveAccess(catalog, ["Feb2027"]).accessibleCodes).toEqual([]);
  expect(deriveAccess([], ["Feb2026"])).toMatchObject({hasAccess:true, accessibleCodes:[], pendingCodes:["Feb2026"]});
});
