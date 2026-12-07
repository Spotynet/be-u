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

export default function CreatePetAdoptionPostPage() {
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
    if (files.length < 1) next.media = "Agrega al menos una foto de la mascota.";
    if (!content.trim()) next.content = "Agrega una descripción.";
    setFieldErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("content", content.trim());
      formData.append("post_type", "pet_adoption");
      files.forEach((f) => formData.append("media", f));
      const {linkedServiceId, linkedGroupSessionId} = parseLinkedPicker(linked);
      appendLinkedFields(formData, {
        linkedSubcategory: subcategory,
        linkedServiceId,
        linkedGroupSessionId,
      });
      await postApi.createPetAdoptionPost(formData);
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Adoptar mascotas"
      description="Publica fotos para encontrar un hogar."
      submitting={submitting}
      submitDisabled={submitting}
      submitLabel="Publicar adopción"
      error={error}
      onSubmit={handleSubmit}
      stage={
        <MediaDropzone
          files={files}
          onChange={(f) => {
            setFiles(f);
            setFieldErrors((e) => ({...e, media: undefined}));
          }}
          max={5}
          label="Fotos"
          hint="Hasta 5 fotos de la mascota"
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
        rows={6}
        placeholder="Cuenta su historia, edad, temperamento…"
        error={fieldErrors.content}
      />
    </CreateStudioLayout>
  );
}
