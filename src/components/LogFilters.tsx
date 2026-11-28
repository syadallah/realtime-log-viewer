type LogFiltersProps = {
  selectedLevel: string;
  selectedService: string;
  onLevelChange: (level: string) => void;
  onServiceChange: (service: string) => void;
  // Available services from the retained logs.
  services: string[];
  // Function to reset both filters.
  onClear: () => void;
};

export function LogFilters({
  selectedLevel,
  selectedService,
  services,
  onLevelChange,
  onServiceChange,
  onClear,
}: LogFiltersProps) {
  return (
    <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
      {/* Select log severity. */}
      <select
        aria-label="Filter by log level"
        value={selectedLevel}
        onChange={(event) => onLevelChange(event.target.value)}
      >
        <option value="all">All levels</option>
        <option value="debug">Debug</option>
        <option value="info">Info</option>
        <option value="warn">Warn</option>
        <option value="error">Error</option>
        <option value="critical">Critical</option>
      </select>

      {/* Select the service that generated the log. */}
      <select
        aria-label="Filter by service"
        value={selectedService}
        onChange={(event) => onServiceChange(event.target.value)}
      >
        <option value="all">All services</option>

        {services.map((service) => (
          <option key={service} value={service}>
            {service}
          </option>
        ))}
      </select>

      {/* Reset both dropdowns. */}
      <button type="button" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}
