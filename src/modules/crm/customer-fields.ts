/**
 * CRM enquiry "customer additional details" — thin naming layer over the
 * generic custom-field platform (`@/modules/core/custom-fields`). Sales admins
 * configure these fields per org under CRM Settings; step 1 of the enquiry
 * flow renders and saves whatever is configured, with no code change needed
 * to add/remove a field.
 */
export const ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE = "crm.enquiry.customer_details";
