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

export default function CreateVideoPostPage() {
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
    if (!files[0]) {
      setMediaError("Agrega un video (máx. 60 s).");
      return;
    }
    setMediaError(undefined);
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("post_type", "video");
      if (content.trim()) formData.append("content", content.trim());
      formData.append("media", files[0]);
      const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(linked);
      appendLinkedFields(formData, {
        linkedSubcategory: subcategory,
        linkedServiceId,
        linkedGroupSessionId,
      });
      await postApi.createVideoPost(formData);
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Video"
      description="Stories-like: expira a las 24 horas."
      submitting={submitting}
      submitDisabled={submitting}
      submitLabel="Publicar video"
      error={error}
      onSubmit={handleSubmit}
      stage={
        <MediaDropzone
          files={files}
          onChange={(f) => {
            setFiles(f);
            setMediaError(undefined);
          }}
          max={1}
          kind="video"
          label="Video"
          hint="Hasta 60 segundos · MP4 o similar"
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
        rows={4}
        placeholder="Escribe algo sobre este trabajo…"
        helperText="Opcional"
      />
    </CreateStudioLayout>
  );
}
