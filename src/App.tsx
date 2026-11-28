import { useEffect, useState, useRef } from "react";
import { Workbench } from "./firehose/Workbench";
import { firehose } from "./firehose/source";
import { LogEntry } from "./firehose/types";
import { LogFilters } from "./components/LogFilters";

export default function App() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [selectedService, setSelectedService] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const bufferRef = useRef<LogEntry[]>([]);

  useEffect(() => {
    // Maximum number of logs retained in React state.
    const MAX_LOGS = 2000;

    // Process incoming logs every 100 milliseconds.
    const FLUSH_INTERVAL = 100;

    // Wait 6 seconds before reconnecting.
    const RECONNECT_DELAY = 6000;

    // Track whether React has cleaned up this effect.
    let stopped = false;

    // Hold the reconnect timer so we can cancel it.
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    // Subscribe to incoming log entries.
    const unsubscribeEntry = firehose.on("entry", (entry) => {
      // Collect entries without triggering a React render.
      bufferRef.current.push(entry);
    });

    // Listen for unexpected connection closures.
    const unsubscribeClose = firehose.on("close", () => {
      // Do not reconnect after intentional cleanup.
      if (stopped) return;

      // Avoid scheduling multiple reconnect attempts.
      if (reconnectTimer !== null) return;

      // Schedule a reconnect after a short delay.
      reconnectTimer = setTimeout(() => {
        // Clear the timer reference.
        reconnectTimer = null;

        // Reconnect only if the effect is still active.
        if (!stopped && firehose.status === "closed") {
          firehose.connect();
        }
      }, RECONNECT_DELAY);
    });

    // Buffer processing from Step 4.
    const interval = setInterval(() => {
      // Skip processing if no entries are waiting.
      if (bufferRef.current.length === 0) return;

      // Take all currently buffered entries.
      const batch = bufferRef.current;

      // Reset the buffer for new incoming entries.
      bufferRef.current = [];

      // Update React state once for the entire batch.
      setLogs((prev) => {
        // Build a Set of retained IDs.
        const seenIds = new Set(prev.map((log) => log.id));

        // Copy the currently retained logs.
        const updatedLogs = [...prev];

        // Process new entries in arrival order.
        for (const entry of batch) {
          // Skip duplicate IDs.
          if (seenIds.has(entry.id)) continue;

          // Record the ID to prevent duplicates in this batch.
          seenIds.add(entry.id);

          // Append the unique entry.
          updatedLogs.push(entry);
        }

        // Avoid unnecessary state changes if nothing is new.
        if (updatedLogs.length === prev.length) return prev;

        // Retain only the newest 2,000 entries.
        return updatedLogs.slice(-MAX_LOGS);
      });
    }, FLUSH_INTERVAL);

    // Connect after registering our listeners.
    firehose.connect();

    // React runs this cleanup when removing the effect.
    return () => {
      // Mark this as an intentional shutdown.
      stopped = true;

      // Cancel any reconnect attempt still waiting.
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
      }

      // Stop receiving entry and close events.
      unsubscribeEntry();
      unsubscribeClose();

      // Stop the batching timer.
      clearInterval(interval);

      // Close the Firehose connection.
      firehose.disconnect();
    };
  }, []);

  const filteredLogs = logs.filter((log) => {
    const matchesLevel = selectedLevel === "all" || log.level === selectedLevel;

    const matchesService =
      selectedService === "all" || log.service === selectedService;

    const matchesSearch = log.message
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase());

    return matchesLevel && matchesService && matchesSearch;
  });

  // Build the list of services for the dropdown.
  const uniqueServices = [...new Set(logs.map((log) => log.service))].sort();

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

      {/* Display the filters. */}
      <LogFilters
        selectedLevel={selectedLevel}
        selectedService={selectedService}
        services={uniqueServices}
        onLevelChange={setSelectedLevel}
        onServiceChange={setSelectedService}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClear={() => {
          setSelectedLevel("all");
          setSelectedService("all");
          setSearchQuery("");
        }}
      />

      {/* Display the incoming logs. */}
      <div>
        {filteredLogs.map((log) => (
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
