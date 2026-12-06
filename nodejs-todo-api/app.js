const express = require("express");
const { closePool, executeQuery } = require("./db");

const app = express();
const PORT = 3000;

app.use(express.json());

// サーバーエラーを処理
function handleServerError(res, error, message = "サーバーエラー") {
  console.error(error);
  return res.status(500).json({ error: message });
}

// ToDo情報（タイトルと優先度）を受け取り、新しいデータを追加する。
app.post("/todos", async (req, res) => {
  try {
    const { title, priority } = req.body;
    const status = "未着手";
    const result = await executeQuery(
      "INSERT INTO todos (title, priority, status) VALUES (?, ?, ?)",
      [title, priority, status],
    );

    return res.status(201).json({
      id: result.insertId,
      title,
      priority,
      status,
    });
  } catch (err) {
    return handleServerError(res, err, "ToDoの作成に失敗しました。");
  }
});

// 全ToDoのデータを取得する。
app.get("/todos", async (req, res) => {
  try {
    const rows = await executeQuery(
      "SELECT id, title, priority, status FROM todos",
    );

    return res.status(200).json(rows);
  } catch (err) {
    return handleServerError(res, err, "ToDoの取得に失敗しました。");
  }
});

// 指定したToDoを更新
app.put("/todos/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, priority, status } = req.body;
    const result = await executeQuery(
      "UPDATE todos SET title = ?, priority = ?, status = ? WHERE id = ?",
      [title, priority, status, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: "ToDoが見つかりません。",
      });
    }
    return res.status(200).json({ id, title, priority, status });
  } catch (err) {
    return handleServerError(res, err, "ToDoの更新に失敗しました。");
  }
});

// 指定したToDoを削除
app.delete("/todos/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const result = await executeQuery("DELETE FROM todos WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "ToDoが見つかりません。" });
    }
    return res.status(200).json({ message: "ToDoを削除しました。" });
  } catch (err) {
    return handleServerError(res, err, "ToDoの削除に失敗しました。");
  }
});

// Webサーバーを起動
const server = app.listen(PORT, () => {
  console.log(`Webサーバーをポート${PORT}で起動しました。`);
});

let shuttingDown = false;

function shutdown() {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  server.close(async (err) => {
    if (err) {
      console.error(err);
      process.exitCode = 1;
    }
    await closePool();
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
process.on("SIGHUP", shutdown);
