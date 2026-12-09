import { useQuery } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View } from "react-native";
import { Pressable } from "../../../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { go, goReplace } from "../../../src/utils/nav";

import { api } from "../../../src/api/client";
import type { BlogBlock, BlogPostWrite, BlogSection } from "../../../src/api/blogTypes";
import { useAuth } from "../../../src/auth/AuthContext";
import { BlogBody } from "../../../src/components/blog/BlogBody";
import { Button, ErrorText, Input, Screen } from "../../../src/components/ui";
import { colors, radius, spacing } from "../../../src/theme/colors";
import { statusLabel } from "../../../src/utils/blogFormat";
import { mediaSrc } from "../../../src/utils/format";

function emptyParagraph(): BlogBlock {
  return { type: "paragraph", inlines: [{ text: "" }] };
}

function blocksFromPost(body?: BlogBlock[] | null): BlogBlock[] {
  if (Array.isArray(body) && body.length) {
    return body.map((block) => ({ ...block }));
  }
  return [emptyParagraph()];
}

function paragraphText(block: BlogBlock): string {
  if (block.type === "h2" || block.type === "h3") return block.text || "";
  if (block.type === "paragraph") {
    return (block.inlines || []).map((i) => i.text).join("");
  }
  if (block.type === "list") {
    return (block.items || [])
      .map((item) => (item || []).map((i) => i.text).join(""))
      .join("\n");
  }
  return "";
}

function setParagraphText(block: BlogBlock, text: string): BlogBlock {
  if (block.type === "h2" || block.type === "h3") return { ...block, text };
  if (block.type === "list") {
    const lines = text.split("\n").filter((line) => line.trim().length > 0);
    return {
      type: "list",
      ordered: Boolean(block.ordered),
      items: (lines.length ? lines : [""]).map((line) => [{ text: line }]),
    };
  }
  return { type: "paragraph", inlines: [{ text }] };
}

type EditorState = {
  title: string;
  excerpt: string;
  section_id: number | null;
  cover_url: string;
  body: BlogBlock[];
  tags: string[];
  status: string;
  rejection_reason: string;
};

export default function BlogWriteScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);
  const { isAuthenticated } = useAuth();
  const [draft, setDraft] = useState<EditorState | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const sectionsQuery = useQuery({
    queryKey: ["blog-sections"],
    queryFn: () => api.getBlogSections(),
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login");
      return;
    }
    if (!postId) return;
    let cancelled = false;
    (async () => {
      try {
        const post = await api.getMyBlogPost(postId);
        if (cancelled) return;
        setDraft({
          title: post.title || "",
          excerpt: post.excerpt || "",
          section_id: post.section?.id ?? null,
          cover_url: post.cover_url || "",
          body: blocksFromPost(post.body),
          tags: (post.tags || []).map((t) => t.name),
          status: post.status,
          rejection_reason: post.rejection_reason || "",
        });
        setNotice(statusLabel(post.status));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Не найдено");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, postId]);

  const payload = useMemo((): BlogPostWrite | null => {
    if (!draft) return null;
    return {
      title: draft.title,
      excerpt: draft.excerpt,
      seo_description: draft.excerpt,
      section_id: draft.section_id,
      brand_id: null,
      model_id: null,
      cover_url: draft.cover_url,
      body: draft.body,
      tags: draft.tags,
    };
  }, [draft]);

  const patch = (partial: Partial<EditorState>) => {
    setDraft((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const save = async () => {
    if (!payload) return;
    setBusy(true);
    setError("");
    try {
      const saved = await api.updateBlogPost(postId, payload);
      setDraft({
        title: saved.title || "",
        excerpt: saved.excerpt || "",
        section_id: saved.section?.id ?? null,
        cover_url: saved.cover_url || "",
        body: blocksFromPost(saved.body),
        tags: (saved.tags || []).map((t) => t.name),
        status: saved.status,
        rejection_reason: saved.rejection_reason || "",
      });
      setNotice("Сохранено · " + statusLabel(saved.status));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка сохранения");
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!payload) return;
    setBusy(true);
    setError("");
    try {
      await api.updateBlogPost(postId, payload);
      const saved = await api.submitBlogPost(postId);
      setNotice(statusLabel(saved.status));
      setDraft((prev) => (prev ? { ...prev, status: saved.status } : prev));
      Alert.alert("Отправлено", "Материал ушёл на проверку.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить");
    } finally {
      setBusy(false);
    }
  };

  const pickCover = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const form = new FormData();
    form.append("file", {
      uri: asset.uri,
      name: asset.fileName || "cover.jpg",
      type: asset.mimeType || "image/jpeg",
    } as unknown as Blob);
    setBusy(true);
    setError("");
    try {
      const uploaded = await api.uploadBlogImage(form);
      patch({ cover_url: uploaded.url });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить обложку");
    } finally {
      setBusy(false);
    }
  };

  const addBlock = (type: "paragraph" | "h2" | "list") => {
    if (!draft) return;
    const next: BlogBlock =
      type === "h2"
        ? { type: "h2", text: "" }
        : type === "list"
          ? { type: "list", ordered: false, items: [[{ text: "" }]] }
          : emptyParagraph();
    patch({ body: [...draft.body, next] });
  };

  const removeBlock = (index: number) => {
    if (!draft) return;
    const body = draft.body.filter((_, i) => i !== index);
    patch({ body: body.length ? body : [emptyParagraph()] });
  };

  if (!draft) {
    return (
      <Screen style={styles.center}>
        {error ? <ErrorText>{error}</ErrorText> : <ActivityIndicator color={colors.accent} />}
      </Screen>
    );
  }

  const sections: BlogSection[] = sectionsQuery.data ?? [];

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.bar}>
            <Text style={styles.status}>{notice || statusLabel(draft.status)}</Text>
            <View style={styles.barActions}>
              <Pressable style={styles.barBtn} onPress={() => setPreview((v) => !v)}>
                <Text style={styles.barBtnText}>{preview ? "Редактор" : "Превью"}</Text>
              </Pressable>
            </View>
          </View>

          {draft.rejection_reason ? (
            <Text style={styles.reject}>Причина отклонения: {draft.rejection_reason}</Text>
          ) : null}
          <ErrorText>{error}</ErrorText>

          {preview ? (
            <View style={styles.preview}>
              {draft.cover_url ? (
                <Image source={{ uri: mediaSrc(draft.cover_url) }} style={styles.cover} contentFit="cover" />
              ) : null}
              <Text style={styles.previewTitle}>{draft.title || "Без заголовка"}</Text>
              <BlogBody blocks={draft.body} />
            </View>
          ) : (
            <View style={styles.form}>
              <Pressable style={styles.coverPick} onPress={pickCover}>
                {draft.cover_url ? (
                  <Image source={{ uri: mediaSrc(draft.cover_url) }} style={styles.cover} contentFit="cover" />
                ) : (
                  <Text style={styles.coverHint}>Выбрать обложку</Text>
                )}
              </Pressable>

              <Input
                value={draft.title}
                onChangeText={(title) => patch({ title })}
                placeholder="Заголовок"
                style={styles.titleInput}
              />
              <Input
                value={draft.excerpt}
                onChangeText={(excerpt) => patch({ excerpt })}
                placeholder="Краткое описание"
                multiline
                style={styles.excerptInput}
              />

              <Text style={styles.label}>Раздел</Text>
              <View style={styles.chips}>
                {sections.map((s) => (
                  <Pressable
                    key={s.id}
                    style={[styles.chip, draft.section_id === s.id && styles.chipActive]}
                    onPress={() => patch({ section_id: s.id })}
                  >
                    <Text style={[styles.chipText, draft.section_id === s.id && styles.chipTextActive]}>
                      {s.title}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.label}>Текст</Text>
              {draft.body.map((block, index) => (
                <View key={index} style={styles.blockCard}>
                  <View style={styles.blockHead}>
                    <Text style={styles.blockType}>
                      {block.type === "h2" ? "Подзаголовок" : block.type === "list" ? "Список" : "Абзац"}
                    </Text>
                    <Pressable onPress={() => removeBlock(index)}>
                      <Text style={styles.remove}>Удалить</Text>
                    </Pressable>
                  </View>
                  <TextInput
                    style={styles.blockInput}
                    value={paragraphText(block)}
                    onChangeText={(text) => {
                      const body = [...draft.body];
                      body[index] = setParagraphText(block, text);
                      patch({ body });
                    }}
                    multiline
                    placeholder={
                      block.type === "list" ? "Каждый пункт с новой строки" : "Текст блока"
                    }
                    placeholderTextColor={colors.muted}
                    showSoftInputOnFocus
                  />
                </View>
              ))}

              <View style={styles.addRow}>
                <Pressable style={styles.addBtn} onPress={() => addBlock("paragraph")}>
                  <Text style={styles.addText}>+ Абзац</Text>
                </Pressable>
                <Pressable style={styles.addBtn} onPress={() => addBlock("h2")}>
                  <Text style={styles.addText}>+ Заголовок</Text>
                </Pressable>
                <Pressable style={styles.addBtn} onPress={() => addBlock("list")}>
                  <Text style={styles.addText}>+ Список</Text>
                </Pressable>
              </View>

              <Text style={styles.label}>Теги</Text>
              <View style={styles.chips}>
                {draft.tags.map((tag) => (
                  <Pressable
                    key={tag}
                    style={styles.tag}
                    onPress={() => patch({ tags: draft.tags.filter((t) => t !== tag) })}
                  >
                    <Text style={styles.tagText}>#{tag} ×</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.tagRow}>
                <Input
                  value={tagDraft}
                  onChangeText={setTagDraft}
                  placeholder="Новый тег"
                  style={{ flex: 1 }}
                />
                <Button
                  title="Добавить"
                  variant="secondary"
                  onPress={() => {
                    const name = tagDraft.trim();
                    if (!name) return;
                    if (draft.tags.some((t) => t.toLowerCase() === name.toLowerCase())) {
                      setTagDraft("");
                      return;
                    }
                    patch({ tags: [...draft.tags, name].slice(0, 8) });
                    setTagDraft("");
                  }}
                />
              </View>
            </View>
          )}

          <View style={styles.footerActions}>
            <Button title="Сохранить черновик" onPress={save} loading={busy} variant="secondary" />
            <Button title="На проверку" onPress={submit} loading={busy} />
            {draft.status === "pending" ? (
              <Button
                title="Снять с проверки"
                variant="secondary"
                loading={busy}
                onPress={async () => {
                  setBusy(true);
                  try {
                    const saved = await api.withdrawBlogPost(postId);
                    patch({ status: saved.status });
                    setNotice(statusLabel(saved.status));
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Ошибка");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            ) : null}
            <Button
              title="Удалить"
              variant="danger"
              loading={busy}
              onPress={() => {
                Alert.alert("Удалить публикацию?", "Действие нельзя отменить.", [
                  { text: "Отмена", style: "cancel" },
                  {
                    text: "Удалить",
                    style: "destructive",
                    onPress: async () => {
                      setBusy(true);
                      try {
                        await api.deleteBlogPost(postId);
                        goReplace("/blog/posts");
                      } catch (e) {
                        setError(e instanceof Error ? e.message : "Ошибка удаления");
                        setBusy(false);
                      }
                    },
                  },
                ]);
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  content: { padding: spacing.lg, gap: spacing.md },
  bar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  status: { fontSize: 13, fontWeight: "700", color: colors.text },
  barActions: { flexDirection: "row", gap: 8 },
  barBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  barBtnText: { fontSize: 12, fontWeight: "700", color: colors.accentHover },
  reject: { color: colors.danger, fontSize: 13, lineHeight: 18 },
  form: { gap: spacing.md },
  coverPick: {
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: colors.accentSoft,
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  cover: { width: "100%", height: 180 },
  coverHint: { color: colors.accentHover, fontWeight: "700" },
  titleInput: { fontSize: 22, fontWeight: "800", minHeight: 52 },
  excerptInput: { minHeight: 72, textAlignVertical: "top" },
  label: { fontSize: 13, fontWeight: "700", color: colors.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 12, fontWeight: "600", color: colors.text },
  chipTextActive: { color: colors.textOnDark },
  blockCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  blockHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  blockType: { fontSize: 12, fontWeight: "700", color: colors.muted },
  remove: { fontSize: 12, color: colors.danger, fontWeight: "600" },
  blockInput: {
    minHeight: 72,
    fontSize: 15,
    color: colors.text,
    textAlignVertical: "top",
  },
  addRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  addBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addText: { fontSize: 13, fontWeight: "700", color: colors.text },
  tag: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagText: { color: colors.accentHover, fontWeight: "600", fontSize: 12 },
  tagRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  preview: { gap: spacing.md },
  previewTitle: { fontSize: 26, fontWeight: "800", color: colors.text, lineHeight: 32 },
  footerActions: { gap: 10, marginTop: 8 },
});
