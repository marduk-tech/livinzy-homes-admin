import { Input, Segmented } from "antd";
import { useState } from "react";
import ReactMarkdown from "react-markdown";

interface MarkdownTextAreaProps {
  // value/onChange are injected by the wrapping Form.Item
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

// Plain textarea with a Write/Preview toggle - the text is stored as raw
// markdown and rendered by brickfi-app.
export function MarkdownTextArea({
  value,
  onChange,
  placeholder,
  rows = 8,
}: MarkdownTextAreaProps) {
  const [mode, setMode] = useState<"write" | "preview">("write");

  return (
    <div>
      <Segmented
        size="small"
        value={mode}
        onChange={(v) => setMode(v as "write" | "preview")}
        options={[
          { label: "Write", value: "write" },
          { label: "Preview", value: "preview" },
        ]}
        style={{ marginBottom: 8 }}
      />
      {mode === "write" ? (
        <Input.TextArea
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          rows={rows}
        />
      ) : (
        <div
          style={{
            border: "1px solid #d9d9d9",
            borderRadius: 6,
            padding: "4px 11px",
            minHeight: rows * 22,
            maxHeight: 400,
            overflowY: "auto",
          }}
        >
          {value?.trim() ? (
            <ReactMarkdown>{value}</ReactMarkdown>
          ) : (
            <span style={{ color: "#bfbfbf" }}>Nothing to preview</span>
          )}
        </div>
      )}
    </div>
  );
}
