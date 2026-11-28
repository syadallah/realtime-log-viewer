import { useEffect, useState } from "react";
import { Workbench } from "./firehose/Workbench";
import { firehose } from "./firehose/source";
import { LogEntry } from "./firehose/types";

export default function App() {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    // Subscribe to incoming log entries before connecting.
    const unsubscribe = firehose.on("entry", (entry) => {
      // Add the new log to the previous list.
      setLogs((prev) => {
        // Check for duplicate.
        const isDuplicate = prev.some((log) => log.id === entry.id)
        if (isDuplicate) return prev

        return [...prev, entry];
      });
    });

    // Connect to the Firehose after registering the listener.
    firehose.connect();

    // Clean up the subscription and connection on unmount.
    return () => {
      unsubscribe();
      firehose.disconnect();
    };
  }, []);

  return (
    <main
      style={{
        font: "14px/1.5 system-ui, sans-serif",
        padding: 24,
        color: "#e6edf3",
        background: "#010409",
        minHeight: "100vh",
      }}
    >
      <h1 style={{ fontSize: 18, marginBottom: 8 }}>
        Realtime Log Stream Viewer
      </h1>

      {/* Display the logs count. */}
      <div>Logs Count: {logs.length}</div>

      {/* Display the incoming logs. */}
      <div>
        {logs.map((log) => (
          <div
            key={log.id}
            style={{
              padding: 8,
              borderBottom: "1px solid #fff",
            }}
          >
            <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
            {" | "}
            <span>{log.level.toUpperCase()}</span>
            {" | "}
            <span>{log.service}</span>
            {" | "}
            <span>{log.message}</span>
          </div>
        ))}
      </div>

      <Workbench />

    </main>
  );
}
