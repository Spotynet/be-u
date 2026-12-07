"use client";

import {useEffect, useState, type FormEvent} from "react";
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

export default function CreateMosaicPostPage() {
  const router = useRouter();
  const {user, isInitializing} = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [content, setContent] = useState("");
  const [subcategory, setSubcategory] = useState<string | null>(null);
  const [linked, setLinked] = useState<LinkedPickerValue>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | undefined>();

  useEffect(() => {
    if (!isInitializing && user && !isProviderRole(user.role)) {
      router.replace("/posts/create/photo");
    }
  }, [user, isInitializing, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (files.length < 1) {
      setMediaError("Agrega al menos una imagen (máx. 4).");
      return;
    }
    setMediaError(undefined);
    setSubmitting(true);
    try {
      const formData = new FormData();
      if (content.trim()) formData.append("content", content.trim());
      formData.append("post_type", "mosaic");
      files.forEach((f) => formData.append("media", f));
      const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(linked);
      appendLinkedFields(formData, {
        linkedSubcategory: subcategory,
        linkedServiceId,
        linkedGroupSessionId,
      });
      await postApi.createMosaicPost(formData);
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Mosaico"
      description="Galería creativa de hasta 4 fotos."
      submitting={submitting}
      submitDisabled={submitting}
      submitLabel="Publicar mosaico"
      error={error}
      onSubmit={handleSubmit}
      stage={
        <MediaDropzone
          files={files}
          onChange={(f) => {
            setFiles(f);
            setMediaError(undefined);
          }}
          max={4}
          label="Imágenes"
          hint="Hasta 4 fotos"
          error={mediaError}
        />
      }>
      <SubcategoryChips value={subcategory} onChange={setSubcategory} />
      <LinkedItemPicker
        value={linked}
        onChange={setLinked}
        subcategoryFilter={subcategory}
      />
      <Textarea
        label="Descripción"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={5}
        placeholder="Añade un pie de foto…"
        helperText="Opcional"
      />
    </CreateStudioLayout>
  );
}
