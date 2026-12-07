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

export default function CreateCarouselPostPage() {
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
      setMediaError("Agrega al menos una imagen (máx. 5).");
      return;
    }
    setMediaError(undefined);
    setSubmitting(true);
    try {
      const formData = new FormData();
      if (content.trim()) formData.append("content", content.trim());
      formData.append("post_type", "carousel");
      formData.append("allow_comments", "true");
      files.forEach((f) => formData.append("media", f));
      const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(linked);
      appendLinkedFields(formData, {
        linkedSubcategory: subcategory,
        linkedServiceId,
        linkedGroupSessionId,
      });
      await postApi.createCarouselPost(formData);
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Carrusel"
      description="Hasta 5 fotos en una sola publicación."
      submitting={submitting}
      submitDisabled={submitting}
      submitLabel="Publicar carrusel"
      error={error}
      onSubmit={handleSubmit}
      stage={
        <MediaDropzone
          files={files}
          onChange={(f) => {
            setFiles(f);
            setMediaError(undefined);
          }}
          max={5}
          label="Imágenes"
          hint="Hasta 5 fotos"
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
        placeholder="Describe tu trabajo…"
        helperText="Opcional"
      />
    </CreateStudioLayout>
  );
}
