/** Append optional booking / subcategory fields used by create-post endpoints. */

export type LinkedCreateFields = {
  linkedSubcategory?: string | null;
  linkedServiceId?: number | null;
  linkedGroupSessionId?: number | null;
};

export function appendLinkedFields(
  formData: FormData,
  fields: LinkedCreateFields,
): void {
  const {linkedSubcategory, linkedServiceId, linkedGroupSessionId} = fields;
  if (linkedGroupSessionId != null) {
    formData.append("linked_group_session_id", String(linkedGroupSessionId));
  } else if (linkedServiceId != null) {
    formData.append("linked_service_id", String(linkedServiceId));
  }
  if (linkedSubcategory) {
    formData.append("linked_subcategory", linkedSubcategory);
  }
}
