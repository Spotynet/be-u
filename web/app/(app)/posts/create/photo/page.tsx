"use client";

import {useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Textarea} from "@/components/ui/Textarea";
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

export default function CreatePhotoPostPage() {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [content, setContent] = useState("");
  const [subcategory, setSubcategory] = useState<string | null>(null);
  const [linked, setLinked] = useState<LinkedPickerValue>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    media?: string;
    content?: string;
  }>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const next: typeof fieldErrors = {};
    if (!files[0]) next.media = "Selecciona una imagen.";
    if (!content.trim()) next.content = "Agrega una descripción.";
    setFieldErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("content", content.trim());
      formData.append("post_type", "photo");
      formData.append("media", files[0]);
      const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(linked);
      appendLinkedFields(formData, {
        linkedSubcategory: subcategory,
        linkedServiceId,
        linkedGroupSessionId,
      });
      await postApi.createPhotoPost(formData);
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Foto"
      description="Comparte una imagen en el feed."
      submitting={submitting}
      submitDisabled={submitting}
      error={error}
      onSubmit={handleSubmit}
      stage={
        <MediaDropzone
          files={files}
          onChange={(f) => {
            setFiles(f);
            setFieldErrors((e) => ({...e, media: undefined}));
          }}
          max={1}
          label="Imagen"
          hint="JPG o PNG"
          error={fieldErrors.media}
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
        onChange={(e) => {
          setContent(e.target.value);
          setFieldErrors((fe) => ({...fe, content: undefined}));
        }}
        rows={5}
        placeholder="Escribe algo sobre este trabajo…"
        error={fieldErrors.content}
      />
    </CreateStudioLayout>
  );
}
