import { Input } from '../../../components/ui/Input';
import { Textarea } from '../../../components/ui/Textarea';
import { Select } from '../../../components/ui/Select';

/**
 * Renders dynamic registration fields from saved MongoDB schema.
 * Supports controlled values/errors (used in public registration) or preview mode.
 */
export const DynamicFormRenderer = ({
  fields = [],
  values = {},
  errors = {},
  onChange = () => {},
  onFileChange = () => {},
  disabled = false,
  previewOnly = false
}) => {
  const sorted = [...fields].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      {sorted.map((field) => {
        const val = values[field.key];
        const err = errors[field.key];

        if (field.type === 'long_text') {
          return (
            <Textarea
              key={field.key}
              label={field.label}
              placeholder={field.placeholder}
              hint={field.helpText}
              required={field.required}
              disabled={disabled}
              readOnly={previewOnly}
              value={val ?? ''}
              error={err}
              rows={3}
              onChange={(e) => onChange(field.key, e.target.value)}
            />
          );
        }

        if (field.type === 'dropdown') {
          return (
            <Select
              key={field.key}
              label={field.label}
              hint={field.helpText}
              required={field.required}
              disabled={disabled}
              value={val ?? ''}
              error={err}
              options={[
                { value: '', label: field.placeholder || 'Select an option...' },
                ...(field.options || []).map((opt) => ({ value: opt, label: opt }))
              ]}
              onChange={(e) => onChange(field.key, e.target.value)}
            />
          );
        }

        if (field.type === 'radio') {
          return (
            <div key={field.key} className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                {field.label}
                {field.required && <span className="text-rose-500 ml-0.5">*</span>}
              </label>
              <div className="space-y-2">
                {(field.options || []).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name={field.key}
                      value={opt}
                      checked={val === opt}
                      disabled={disabled || previewOnly}
                      onChange={() => onChange(field.key, opt)}
                      className="h-4 w-4 text-indigo-600 border-slate-300 focus:ring-indigo-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
              {err ? (
                <p className="text-xs font-medium text-rose-600">{err}</p>
              ) : field.helpText ? (
                <p className="text-xs text-slate-500">{field.helpText}</p>
              ) : null}
            </div>
          );
        }

        if (field.type === 'checkbox') {
          const opts = field.options || [];
          if (opts.length === 0) {
            return (
              <div key={field.key} className="space-y-1.5">
                <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    disabled={disabled || previewOnly}
                    onChange={(e) => onChange(field.key, e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    {field.label}
                    {field.required && <span className="text-rose-500 ml-0.5">*</span>}
                  </span>
                </label>
                {err ? (
                  <p className="text-xs font-medium text-rose-600">{err}</p>
                ) : field.helpText ? (
                  <p className="text-xs text-slate-500">{field.helpText}</p>
                ) : null}
              </div>
            );
          }

          const selected = Array.isArray(val) ? val : [];
          const toggleOption = (opt) => {
            if (selected.includes(opt)) {
              onChange(
                field.key,
                selected.filter((v) => v !== opt)
              );
            } else {
              onChange(field.key, [...selected, opt]);
            }
          };

          return (
            <div key={field.key} className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                {field.label}
                {field.required && <span className="text-rose-500 ml-0.5">*</span>}
              </label>
              <div className="space-y-2">
                {opts.map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selected.includes(opt)}
                      disabled={disabled || previewOnly}
                      onChange={() => toggleOption(opt)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
              {err ? (
                <p className="text-xs font-medium text-rose-600">{err}</p>
              ) : field.helpText ? (
                <p className="text-xs text-slate-500">{field.helpText}</p>
              ) : null}
            </div>
          );
        }

        if (field.type === 'file') {
          return (
            <div key={field.key} className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700">
                {field.label}
                {field.required && <span className="text-rose-500 ml-0.5">*</span>}
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                disabled={disabled || previewOnly}
                onChange={(e) => onFileChange(field.key, e.target.files?.[0] || null)}
                className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
              />
              {err ? (
                <p className="text-xs font-medium text-rose-600">{err}</p>
              ) : field.helpText ? (
                <p className="text-xs text-slate-500">{field.helpText}</p>
              ) : null}
            </div>
          );
        }

        const htmlTypeMap = {
          short_text: 'text',
          email: 'email',
          phone: 'tel',
          number: 'number',
          date: 'date'
        };

        return (
          <Input
            key={field.key}
            label={field.label}
            type={htmlTypeMap[field.type] || 'text'}
            placeholder={field.placeholder}
            hint={field.helpText}
            required={field.required}
            disabled={disabled}
            readOnly={previewOnly}
            value={val ?? ''}
            error={err}
            min={field.type === 'number' && field.validation?.min != null ? field.validation.min : undefined}
            max={field.type === 'number' && field.validation?.max != null ? field.validation.max : undefined}
            onChange={(e) => onChange(field.key, e.target.value)}
          />
        );
      })}
    </div>
  );
};
