"use client";

import {useEffect, useMemo, useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Textarea} from "@/components/ui/Textarea";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {isProviderRole} from "@/lib/roles";
import {
  CreateStudioLayout,
  MediaDropzone,
  SubcategoryChips,
  LinkedItemPicker,
  parseLinkedPicker,
  appendLinkedFields,
  type LinkedPickerValue,
} from "@/features/posts/create";
import {postApi, errorUtils} from "@/lib/api";

export default function CreateBeforeAfterPostPage() {
  const router = useRouter();
  const {user, isInitializing} = useAuth();
  const [before, setBefore] = useState<File[]>([]);
  const [after, setAfter] = useState<File[]>([]);
  const [caption, setCaption] = useState("");
  const [subcategory, setSubcategory] = useState<string | null>(null);
  const [linked, setLinked] = useState<LinkedPickerValue>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);

  const beforeUrl = useMemo(
    () => (before[0] ? URL.createObjectURL(before[0]) : null),
    [before],
  );
  const afterUrl = useMemo(
    () => (after[0] ? URL.createObjectURL(after[0]) : null),
    [after],
  );

  useEffect(() => {
    return () => {
      if (beforeUrl) URL.revokeObjectURL(beforeUrl);
      if (afterUrl) URL.revokeObjectURL(afterUrl);
    };
  }, [beforeUrl, afterUrl]);

  useEffect(() => {
    if (!isInitializing && user && !isProviderRole(user.role)) {
      router.replace("/posts/create/photo");
    }
  }, [user, isInitializing, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!before[0] || !after[0]) {
      setSlotError("Agrega las fotos de Antes y Después.");
      return;
    }
    setSlotError(null);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("before", before[0]);
      formData.append("after", after[0]);
      formData.append("caption", caption.trim());
      formData.append("post_type", "before_after");
      const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(linked);
      appendLinkedFields(formData, {
        linkedSubcategory: subcategory,
        linkedServiceId,
        linkedGroupSessionId,
      });
      await postApi.createBeforeAfterPost(formData);
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Antes / Después"
      description="Muestra tu transformación en dos fotos."
      submitting={submitting}
      submitDisabled={submitting}
      error={error || slotError}
      onSubmit={handleSubmit}
      stage={
        <div className="nabbi-create-ba-stage">
          <div className="nabbi-create-ba">
            <MediaDropzone
              files={before}
              onChange={(f) => {
                setBefore(f);
                setSlotError(null);
              }}
              max={1}
              label="Antes"
              hint="Foto inicial"
            />
            <MediaDropzone
              files={after}
              onChange={(f) => {
                setAfter(f);
                setSlotError(null);
              }}
              max={1}
              label="Después"
              hint="Resultado"
            />
          </div>
          {beforeUrl && afterUrl ? (
            <div className="nabbi-create-ba__preview" aria-label="Vista previa">
              <div className="nabbi-create-ba__preview-half">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={beforeUrl} alt="" />
                <span>Antes</span>
              </div>
              <div className="nabbi-create-ba__preview-half">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={afterUrl} alt="" />
                <span>Después</span>
              </div>
            </div>
          ) : null}
        </div>
      }>
      <SubcategoryChips value={subcategory} onChange={setSubcategory} />
      <LinkedItemPicker
        value={linked}
        onChange={setLinked}
        subcategoryFilter={subcategory}
      />
      <Textarea
        label="Descripción"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        rows={5}
        placeholder="Cuenta el cambio…"
        helperText="Opcional"
      />
    </CreateStudioLayout>
  );
}
