import { useEffect, useState, useRef } from "react";
import { Workbench } from "./firehose/Workbench";
import { firehose } from "./firehose/source";
import { LogEntry } from "./firehose/types";

export default function App() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const bufferRef = useRef<LogEntry[]>([]);

  useEffect(() => {
    // Keep only the latest 2,000 unique entries.
    const MAX_LOGS = 2000;

    // Process pending entries every 100 milliseconds.
    const FLUSH_INTERVAL = 100;

    // Subscribe before connecting.
    const unsubscribe = firehose.on("entry", (entry) => {
      // Store each incoming entry without updating React state.
      bufferRef.current.push(entry);
    });

    // Set up a timer that processes buffered entries in batches.
    const interval = setInterval(() => {
      // If the buffer is empty, there's nothing to process.
      if (bufferRef.current.length === 0) return;

      // Take the pending entries.
      const batch = bufferRef.current;

      // Replace the buffer with an empty array.
      // New incoming entries will go into this new buffer.
      bufferRef.current = [];

      // Update React once for the entire batch.
      setLogs((prev) => {
        // Make a Set containing IDs already in our retained logs.
        const seenIds = new Set(prev.map((log) => log.id));

        // Begin with the logs we're currently retaining.
        const updatedLogs = [...prev];

        // Process the newly received entries in arrival order.
        for (const entry of batch) {
          // Ignore entries whose IDs are already known.
          if (seenIds.has(entry.id)) continue;

          // Record this ID to prevent future duplicates.
          seenIds.add(entry.id);

          // Add the new entry to the end of our list.
          updatedLogs.push(entry);
        }

        // If every entry was a duplicate, keep the old state.
        if (updatedLogs.length === prev.length) return prev;

        // Retain only the most recent 2,000 unique entries.
        return updatedLogs.slice(-MAX_LOGS);
      });
    }, FLUSH_INTERVAL);

    // Start delivering entries after registering the listener.
    firehose.connect();

    // React calls this function when cleaning up the effect.
    return () => {
      // Remove the entry listener.
      unsubscribe();

      // Stop the buffer processing timer.
      clearInterval(interval);

      // Close the connection.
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
