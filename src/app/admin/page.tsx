"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { supabase, Tool } from "@/lib/supabase";
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Copy,
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

// Sortable Table Row Component
function SortableRow({
  tool,
  onEdit,
  onDelete,
  onDuplicate,
  deleting,
  duplicating,
}: {
  tool: Tool;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onDuplicate: (tool: Tool) => void;
  deleting: number | null;
  duplicating: number | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tool.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <tr ref={setNodeRef} style={style} className="hover:bg-gray-50">
      {/* Drag Handle */}
      <td className="px-2 py-4 whitespace-nowrap">
        <button
          {...attributes}
          {...listeners}
          className="p-2 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
        {tool.id}
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        {tool.image_url ? (
          <img
            src={tool.image_url}
            alt={tool.title}
            className="w-16 h-9 object-cover border border-gray-200"
          />
        ) : (
          <div className="w-16 h-9 bg-gray-100 border border-gray-200" />
        )}
      </td>
      <td className="px-4 py-4 whitespace-nowrap">
        <div className="text-sm font-medium text-gray-900">{tool.title}</div>
        <div className="text-sm text-gray-500 truncate max-w-xs">
          {tool.description}
        </div>
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
        {tool.price}
      </td>
      <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className="flex items-center justify-end gap-2">
          {/* Duplicate Button */}
          <button
            onClick={() => onDuplicate(tool)}
            disabled={duplicating === tool.id}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-gray-600 hover:text-gray-900 border border-gray-300 hover:border-gray-400 transition-colors disabled:opacity-50"
          >
            {duplicating === tool.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            複製
          </button>
          {/* Edit Button */}
          <Link
            href={`/admin/edit/${tool.id}`}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-gray-600 hover:text-gray-900 border border-gray-300 hover:border-gray-400 transition-colors"
          >
            <Pencil className="w-4 h-4" />
            編集
          </Link>
          {/* Delete Button */}
          <button
            onClick={() => onDelete(tool.id)}
            disabled={deleting === tool.id}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-red-600 hover:text-red-700 border border-red-300 hover:border-red-400 transition-colors disabled:opacity-50"
          >
            {deleting === tool.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            削除
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminPage() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [duplicating, setDuplicating] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    fetchTools();
  }, []);

  async function fetchTools() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("tools")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      setTools(data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "データの取得に失敗しました"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("このツールを削除しますか？")) return;

    try {
      setDeleting(id);
      const { error } = await supabase.from("tools").delete().eq("id", id);
      if (error) throw error;
      setTools(tools.filter((tool) => tool.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "削除に失敗しました");
    } finally {
      setDeleting(null);
    }
  }

  async function handleDuplicate(tool: Tool) {
    try {
      setDuplicating(tool.id);

      // Get max display_order
      const maxOrder = Math.max(...tools.map((t) => t.display_order || 0), 0);

      const { error } = await supabase.from("tools").insert({
        title: `${tool.title}（コピー）`,
        description: tool.description,
        detail_content: tool.detail_content,
        price: tool.price,
        image_url: tool.image_url,
        video_url: tool.video_url,
        button_text: tool.button_text,
        button_url: tool.button_url,
        display_order: maxOrder + 1,
      });

      if (error) throw error;

      // Refresh the list
      await fetchTools();
    } catch (err) {
      alert(err instanceof Error ? err.message : "複製に失敗しました");
    } finally {
      setDuplicating(null);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = tools.findIndex((t) => t.id === active.id);
      const newIndex = tools.findIndex((t) => t.id === over.id);

      const newTools = arrayMove(tools, oldIndex, newIndex);
      setTools(newTools);

      // Save new order to database
      try {
        setSaving(true);
        const updates = newTools.map((tool, index) => ({
          id: tool.id,
          display_order: index,
        }));

        for (const update of updates) {
          const { error } = await supabase
            .from("tools")
            .update({ display_order: update.display_order })
            .eq("id", update.id);

          if (error) throw error;
        }
      } catch (err) {
        alert(err instanceof Error ? err.message : "並び順の保存に失敗しました");
        // Revert on error
        await fetchTools();
      } finally {
        setSaving(false);
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center gap-2 text-red-600">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-semibold text-gray-900">
                ツール管理
              </h1>
              {saving && (
                <span className="text-sm text-gray-500 flex items-center gap-1">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  保存中...
                </span>
              )}
            </div>
            <Link
              href="/"
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              サイトを見る
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Action Bar */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/admin/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            新規作成
          </Link>
          <p className="text-sm text-gray-500">
            ドラッグ＆ドロップで並び順を変更できます
          </p>
        </div>

        {/* Tools Table */}
        <div className="bg-white border border-gray-200 overflow-hidden">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-10">
                    {/* Drag handle column */}
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    画像
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    タイトル
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    価格
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tools.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-gray-500"
                    >
                      ツールが登録されていません
                    </td>
                  </tr>
                ) : (
                  <SortableContext
                    items={tools.map((t) => t.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {tools.map((tool) => (
                      <SortableRow
                        key={tool.id}
                        tool={tool}
                        onEdit={(id) => {}}
                        onDelete={handleDelete}
                        onDuplicate={handleDuplicate}
                        deleting={deleting}
                        duplicating={duplicating}
                      />
                    ))}
                  </SortableContext>
                )}
              </tbody>
            </table>
          </DndContext>
        </div>
      </main>
    </div>
  );
}
