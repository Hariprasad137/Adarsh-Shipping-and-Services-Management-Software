export type MasterKey =
  | "agent-master"
  | "charge-master"
  | "port-master"
  | "state-master"
  | "terminal-master"
  | "vessel-master";

export const MASTER_KEYS: MasterKey[] = [
  "agent-master",
  "charge-master",
  "port-master",
  "state-master",
  "terminal-master",
  "vessel-master",
];

export type MasterColumnKind = "text" | "flag" | "status" | "date" | "number" | "textarea";

export interface MasterColumn {
  /** Prisma field name (camelCase). */
  field: string;
  /** Display heading — matches the legacy xlsx column headers for import compatibility. */
  heading: string;
  kind: MasterColumnKind;
  required?: boolean;
}

export interface MasterDefinition {
  key: MasterKey;
  label: string;
  description: string;
  /** Field used to dedupe/upsert on import and enforce uniqueness per org. */
  businessKeyField: string;
  columns: MasterColumn[];
}

export const MASTER_DEFINITIONS: Record<MasterKey, MasterDefinition> = {
  "agent-master": {
    key: "agent-master",
    label: "Agent Master",
    description: "Partner agents used across customer and logistics workflows.",
    businessKeyField: "agentCode",
    columns: [
      { field: "agentCode", heading: "Agent Code", kind: "text", required: true },
      { field: "agentName", heading: "Agent Name", kind: "text", required: true },
      { field: "contactPerson", heading: "Contact Person", kind: "text" },
      { field: "email", heading: "Email", kind: "text" },
      { field: "phone", heading: "Phone", kind: "text" },
      { field: "address", heading: "Address", kind: "textarea" },
      { field: "country", heading: "Country", kind: "text" },
      { field: "branch", heading: "Branch", kind: "text" },
      { field: "supportedPorts", heading: "Supported Ports", kind: "text" },
      { field: "serviceTypes", heading: "Service Types", kind: "text" },
      { field: "shipmentModes", heading: "Shipment Modes", kind: "text" },
      { field: "gstin", heading: "GSTIN", kind: "text" },
      { field: "status", heading: "Status", kind: "status" },
      { field: "notes", heading: "Notes", kind: "textarea" },
    ],
  },
  "charge-master": {
    key: "charge-master",
    label: "Charge Master",
    description: "Billable charge lines used in quotes and service work.",
    businessKeyField: "chargeCode",
    columns: [
      { field: "chargeCode", heading: "Charge Code", kind: "text", required: true },
      { field: "chargeDescription", heading: "Charge Description", kind: "text" },
      { field: "chargeGroup", heading: "Charge Group", kind: "text" },
      { field: "category", heading: "Category", kind: "text" },
      { field: "applicability", heading: "Applicability", kind: "text" },
      { field: "chargeType", heading: "Charge Type", kind: "text" },
      { field: "unit", heading: "Unit", kind: "text" },
      { field: "hsnSacCode", heading: "HSN SAC Code", kind: "text" },
      { field: "nvoccFlag", heading: "NVOCC Flag", kind: "flag" },
      { field: "forwardingFlag", heading: "Forwarding Flag", kind: "flag" },
      { field: "clearanceFlag", heading: "Clearance Flag", kind: "flag" },
      { field: "transportFlag", heading: "Transport Flag", kind: "flag" },
      { field: "airCargoFlag", heading: "Air Cargo Flag", kind: "flag" },
      { field: "warehouseFlag", heading: "Warehouse Flag", kind: "flag" },
      { field: "depositFlag", heading: "Deposit Flag", kind: "flag" },
      { field: "order", heading: "Order", kind: "number" },
      { field: "validFrom", heading: "Valid From", kind: "date" },
      { field: "validTo", heading: "Valid To", kind: "date" },
      { field: "status", heading: "Status", kind: "status" },
      { field: "notes", heading: "Notes", kind: "textarea" },
      { field: "chargeFCode", heading: "Charge F Code", kind: "text" },
      { field: "chargeFDescription", heading: "Charge F Description", kind: "text" },
    ],
  },
  "port-master": {
    key: "port-master",
    label: "Port Master",
    description: "Shipping-port references for sales and service workflows.",
    businessKeyField: "portCode",
    columns: [
      { field: "portCode", heading: "Port Code", kind: "text", required: true },
      { field: "portName", heading: "Port Name", kind: "text", required: true },
      { field: "country", heading: "Country", kind: "text" },
      { field: "status", heading: "Status", kind: "status" },
      { field: "portFCode", heading: "Port F Code", kind: "text" },
      { field: "portFName", heading: "Port F Name", kind: "text" },
      { field: "seaPort", heading: "Sea Port", kind: "flag" },
      { field: "airport", heading: "Airport", kind: "flag" },
    ],
  },
  "state-master": {
    key: "state-master",
    label: "State Master",
    description: "Shared state and regional references for CRM records.",
    businessKeyField: "stateCode",
    columns: [
      { field: "stateCode", heading: "State Code", kind: "text", required: true },
      { field: "stateGstCode", heading: "State GST Code", kind: "text" },
      { field: "stateName", heading: "State Name", kind: "text", required: true },
      { field: "country", heading: "Country", kind: "text" },
      { field: "status", heading: "Status", kind: "status" },
      { field: "stateType", heading: "State Type", kind: "text" },
    ],
  },
  "terminal-master": {
    key: "terminal-master",
    label: "Terminal Master",
    description: "Terminal references tied to shipping and customs operations.",
    businessKeyField: "terminalCode",
    columns: [
      { field: "terminalCode", heading: "Terminal Code", kind: "text", required: true },
      { field: "terminalName", heading: "Terminal Name", kind: "text", required: true },
      { field: "port", heading: "Port", kind: "text" },
      { field: "vendorName", heading: "Vendor Name", kind: "text" },
      { field: "status", heading: "Status", kind: "status" },
    ],
  },
  "vessel-master": {
    key: "vessel-master",
    label: "Vessel Master",
    description: "Vessel references used in customer-facing logistics workflows.",
    businessKeyField: "vesselId",
    columns: [
      { field: "vesselId", heading: "Vessel ID", kind: "text", required: true },
      { field: "vesselName", heading: "Vessel Name", kind: "text", required: true },
      { field: "vesselCallSign", heading: "Vessel Call Sign", kind: "text" },
      { field: "imoNumber", heading: "Imo Number", kind: "text" },
      { field: "vesselOwner", heading: "Vessel Owner", kind: "text" },
      { field: "nationality", heading: "Nationality", kind: "text" },
      { field: "flag", heading: "Flag", kind: "text" },
      { field: "status", heading: "Status", kind: "status" },
    ],
  },
};

export function getMasterDefinition(key: string): MasterDefinition | null {
  return (MASTER_DEFINITIONS as Record<string, MasterDefinition>)[key] ?? null;
}
