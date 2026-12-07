"use client";

import {useEffect, useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {PlusIcon, TrashIcon} from "@heroicons/react/24/outline";
import {Input} from "@/components/ui/Input";
import {Textarea} from "@/components/ui/Textarea";
import {useAuth} from "@/features/auth/hooks/useAuth";
import {CreateStudioLayout} from "@/features/posts/create";
import {postApi, errorUtils} from "@/lib/api";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

export default function CreatePollPostPage() {
  const router = useRouter();
  const {user, isInitializing} = useAuth();
  const [question, setQuestion] = useState("");
  const [caption, setCaption] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    question?: string;
    options?: string;
  }>({});

  useEffect(() => {
    if (!isInitializing && user && (user.role || "").toUpperCase() !== "ADMIN") {
      router.replace("/posts/create");
    }
  }, [user, isInitializing, router]);

  const setOptionAt = (index: number, value: string) => {
    setOptions((prev) => prev.map((o, i) => (i === index ? value : o)));
    setFieldErrors((e) => ({...e, options: undefined}));
  };

  const addOption = () => {
    if (options.length >= MAX_OPTIONS) return;
    setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (index: number) => {
    if (options.length <= MIN_OPTIONS) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedQ = question.trim();
    const trimmedOpts = options.map((o) => o.trim()).filter(Boolean);
    const next: typeof fieldErrors = {};
    if (!trimmedQ) next.question = "Escribe la pregunta.";
    if (trimmedOpts.length < MIN_OPTIONS) {
      next.options = `Agrega al menos ${MIN_OPTIONS} opciones.`;
    }
    setFieldErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await postApi.createPollPost({
        question: trimmedQ,
        options: trimmedOpts,
        ...(caption.trim() ? {caption: caption.trim()} : {}),
      });
      router.push("/feed");
    } catch (err) {
      setError(errorUtils.getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CreateStudioLayout
      title="Encuesta"
      description="Pregunta a la comunidad con varias opciones."
      submitting={submitting}
      submitDisabled={submitting}
      submitLabel="Publicar encuesta"
      error={error}
      onSubmit={handleSubmit}>
      <Input
        label="Pregunta"
        value={question}
        onChange={(e) => {
          setQuestion(e.target.value);
          setFieldErrors((fe) => ({...fe, question: undefined}));
        }}
        placeholder="¿Qué opinas…?"
        error={fieldErrors.question}
      />

      <div className="nabbi-create-poll-opts">
        <div className="nabbi-field__label">
          Opciones{" "}
          <span className="nabbi-field__label-optional">
            ({options.filter((o) => o.trim()).length}/{MAX_OPTIONS})
          </span>
        </div>
        <div className="nabbi-create-poll-opts__list">
          {options.map((opt, i) => (
            <div key={i} className="nabbi-create-poll-opts__row">
              <Input
                label={`Opción ${i + 1}`}
                value={opt}
                onChange={(e) => setOptionAt(i, e.target.value)}
                placeholder={`Opción ${i + 1}`}
              />
              {options.length > MIN_OPTIONS ? (
                <button
                  type="button"
                  className="nabbi-create-poll-opts__remove"
                  aria-label={`Quitar opción ${i + 1}`}
                  onClick={() => removeOption(i)}>
                  <TrashIcon className="h-5 w-5" aria-hidden />
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {fieldErrors.options ? (
          <p className="nabbi-field__error" role="alert">
            {fieldErrors.options}
          </p>
        ) : null}
        {options.length < MAX_OPTIONS ? (
          <button
            type="button"
            className="nabbi-create-poll-opts__add"
            onClick={addOption}>
            <PlusIcon className="h-5 w-5" aria-hidden />
            Añadir opción
          </button>
        ) : null}
      </div>

      <Textarea
        label="Texto adicional"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        rows={3}
        placeholder="Contexto opcional…"
        helperText="Opcional"
      />
    </CreateStudioLayout>
  );
}
