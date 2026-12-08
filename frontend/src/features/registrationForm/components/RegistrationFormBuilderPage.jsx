import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Save,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { eventsApi } from '../../events/api/eventsApi';
import { registrationFormApi } from '../api/registrationFormApi';
import { DynamicFormRenderer } from './DynamicFormRenderer';
import { ROUTES, buildEventRoute } from '../../../constants/routes';
import { Card, CardBody, CardHeader } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Spinner } from '../../../components/ui/Spinner';
import { ErrorState } from '../../../components/ui/ErrorState';
import { extractApiErrorMessage } from '../../../utils/error';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload' }
];

const toFieldKey = (label) => {
  const cleaned = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return `field_${Date.now().toString().slice(-4)}`;
  return /^[a-z]/.test(cleaned) ? cleaned : `f_${cleaned}`;
};

export const RegistrationFormBuilderPage = () => {
  const { eventId } = useParams();
  const queryClient = useQueryClient();

  const [fields, setFields] = useState([]);
  const [expandedIndex, setExpandedIndex] = useState(0);
  const [newFieldType, setNewFieldType] = useState('short_text');

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => eventsApi.getById(eventId)
  });

  const formQuery = useQuery({
    queryKey: ['registrationForm', eventId],
    queryFn: () => registrationFormApi.get(eventId)
  });

  useEffect(() => {
    if (formQuery.data?.fields) {
      setFields(formQuery.data.fields);
    }
  }, [formQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => registrationFormApi.save(eventId, payload),
    onSuccess: (saved) => {
      setFields(saved.fields);
      queryClient.setQueryData(['registrationForm', eventId], saved);
      toast.success('Registration form saved');
    },
    onError: (err) => toast.error(extractApiErrorMessage(err))
  });

  if (eventQuery.isLoading || formQuery.isLoading) {
    return <Spinner className="py-20" label="Loading registration form builder..." />;
  }

  if (eventQuery.isError || formQuery.isError) {
    return (
      <ErrorState
        title="Could not load registration form"
        message={extractApiErrorMessage(eventQuery.error || formQuery.error)}
        onRetry={() => {
          eventQuery.refetch();
          formQuery.refetch();
        }}
      />
    );
  }

  const event = eventQuery.data;

  const addField = () => {
    const labelMap = {
      short_text: 'Company / College',
      long_text: 'Additional Notes',
      email: 'Work Email',
      phone: 'Alternate Phone',
      number: 'Years of Experience',
      dropdown: 'T-Shirt Size',
      radio: 'Attendance Mode',
      checkbox: 'Interests',
      date: 'Date of Birth',
      file: 'Resume / ID Document'
    };
    const label = labelMap[newFieldType] || 'Custom Field';
    let baseKey = toFieldKey(label);
    const existingKeys = new Set(fields.map((f) => f.key));
    let key = baseKey;
    let suffix = 2;
    while (existingKeys.has(key)) {
      key = `${baseKey}_${suffix}`;
      suffix += 1;
    }

    const needsOptions = newFieldType === 'dropdown' || newFieldType === 'radio';
    const nextField = {
      key,
      label,
      type: newFieldType,
      placeholder: '',
      helpText: '',
      required: false,
      options: needsOptions ? ['Option 1', 'Option 2'] : [],
      validation: { minLength: null, maxLength: null, min: null, max: null },
      order: fields.length
    };

    const next = [...fields, nextField];
    setFields(next);
    setExpandedIndex(next.length - 1);
  };

  const updateField = (idx, patch) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  const removeField = (idx) => {
    if (fields.length <= 1) {
      toast.error('Form must contain at least one field.');
      return;
    }
    setFields((prev) =>
      prev.filter((_, i) => i !== idx).map((f, order) => ({ ...f, order }))
    );
    setExpandedIndex(-1);
  };

  const moveField = (idx, direction) => {
    const target = idx + direction;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setFields(next.map((f, order) => ({ ...f, order })));
    setExpandedIndex(target);
  };

  const handleSave = () => {
    const normalized = fields.map((f, idx) => ({
      ...f,
      order: idx,
      options: (f.options || []).map((o) => o.trim()).filter(Boolean)
    }));
    saveMutation.mutate(normalized);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to={buildEventRoute(ROUTES.EVENT_DETAIL, eventId)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {event.title}
          </Link>
          <h1 className="mt-1 text-lg font-bold text-slate-900">
            Dynamic Registration Form Builder
          </h1>
        </div>

        <Button size="sm" onClick={handleSave} isLoading={saveMutation.isPending}>
          <Save className="h-4 w-4" />
          Save Form Configuration
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Field Builder */}
        <div className="lg:col-span-7 space-y-4">
          <Card>
            <CardBody className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Select
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value)}
                  options={FIELD_TYPES}
                />
              </div>
              <Button type="button" onClick={addField}>
                <Plus className="h-4 w-4" />
                Add Field
              </Button>
            </CardBody>
          </Card>

          <div className="space-y-3">
            {fields.map((field, idx) => {
              const isExpanded = expandedIndex === idx;
              const supportsOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);
              const supportsLength = ['short_text', 'long_text'].includes(field.type);
              const supportsRange = field.type === 'number';

              return (
                <Card key={`${field.key}-${idx}`}>
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setExpandedIndex(isExpanded ? -1 : idx)}
                      className="flex flex-1 items-center gap-2 text-left min-w-0 cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {field.label}
                          </span>
                          {field.required && <Badge variant="indigo">Required</Badge>}
                        </div>
                        <p className="text-xs text-slate-500 font-mono">
                          {field.key} &middot; {field.type}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Move field up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        aria-label="Move field down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                        aria-label="Delete field"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-slate-100 px-4 py-4 space-y-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Input
                          label="Field Label"
                          value={field.label}
                          onChange={(e) => updateField(idx, { label: e.target.value })}
                        />
                        <Input
                          label="Unique Field Key"
                          value={field.key}
                          hint="Lowercase letters, numbers, underscores"
                          onChange={(e) =>
                            updateField(idx, {
                              key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
                            })
                          }
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Select
                          label="Field Type"
                          value={field.type}
                          options={FIELD_TYPES}
                          onChange={(e) => updateField(idx, { type: e.target.value })}
                        />
                        <Input
                          label="Placeholder"
                          value={field.placeholder || ''}
                          onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                        />
                      </div>

                      <Input
                        label="Help Text (optional)"
                        value={field.helpText || ''}
                        onChange={(e) => updateField(idx, { helpText: e.target.value })}
                      />

                      <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(field.required)}
                          onChange={(e) => updateField(idx, { required: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>Required field</span>
                      </label>

                      {supportsOptions && (
                        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">
                              Options {field.type === 'checkbox' ? '(leave empty for single consent checkbox)' : ''}
                            </span>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                updateField(idx, {
                                  options: [
                                    ...(field.options || []),
                                    `Option ${(field.options?.length || 0) + 1}`
                                  ]
                                })
                              }
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add Option
                            </Button>
                          </div>

                          {(field.options || []).map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2">
                              <Input
                                value={opt}
                                onChange={(e) => {
                                  const nextOpts = [...(field.options || [])];
                                  nextOpts[optIdx] = e.target.value;
                                  updateField(idx, { options: nextOpts });
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateField(idx, {
                                    options: (field.options || []).filter((_, i) => i !== optIdx)
                                  })
                                }
                                className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                aria-label="Remove option"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {supportsLength && (
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            label="Min Length (optional)"
                            type="number"
                            min="0"
                            value={field.validation?.minLength ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  minLength: e.target.value === '' ? null : Number(e.target.value)
                                }
                              })
                            }
                          />
                          <Input
                            label="Max Length (optional)"
                            type="number"
                            min="1"
                            value={field.validation?.maxLength ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  maxLength: e.target.value === '' ? null : Number(e.target.value)
                                }
                              })
                            }
                          />
                        </div>
                      )}

                      {supportsRange && (
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            label="Minimum Value (optional)"
                            type="number"
                            value={field.validation?.min ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  min: e.target.value === '' ? null : Number(e.target.value)
                                }
                              })
                            }
                          />
                          <Input
                            label="Maximum Value (optional)"
                            type="number"
                            value={field.validation?.max ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  max: e.target.value === '' ? null : Number(e.target.value)
                                }
                              })
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24">
            <CardHeader
              title="Participant Form Preview"
              description="This is how your dynamic form renders on the public registration page."
            />
            <CardBody>
              <DynamicFormRenderer fields={fields} previewOnly />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};
