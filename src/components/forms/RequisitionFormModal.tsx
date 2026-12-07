import React, { useEffect, useState } from 'react';
import { useTalentTrack } from '../../store/TalentTrackContext';
import { Department, Requisition } from '../../types';
import { todayIso } from '../../utils/dates';
import { validateRequisition } from '../../utils/validation';
import { Modal } from '../Modal';

interface RequisitionFormModalProps {
  open: boolean;
  editingReq?: Requisition | null;
  onClose: () => void;
  onSaved?: (reqId: string) => void;
}

const DEPARTMENTS: Department[] = [
  'Consulting',
  'Finance',
  'HR Operations',
  'Sales',
];

export const RequisitionFormModal: React.FC<RequisitionFormModalProps> = ({
  open,
  editingReq,
  onClose,
  onSaved,
}) => {
  const { users, currentUser, saveRequisition } = useTalentTrack();

  const hiringManagers = users.filter((u) => u.role === 'Hiring Manager');

  const [jobTitle, setJobTitle] = useState('');
  const [department, setDepartment] = useState<Department>('Consulting');
  const [location, setLocation] = useState('');
  const [openings, setOpenings] = useState<string>('1');
  const [targetCloseDate, setTargetCloseDate] = useState('');
  const [hiringManager, setHiringManager] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingReq) {
      setJobTitle(editingReq.jobTitle);
      setDepartment(editingReq.department);
      setLocation(editingReq.location);
      setOpenings(String(editingReq.openings));
      setTargetCloseDate(editingReq.targetCloseDate || '');
      setHiringManager(editingReq.hiringManager);
      setDescription(editingReq.description || '');
    } else {
      setJobTitle('');
      setDepartment('Consulting');
      setLocation('Bengaluru');
      setOpenings('1');
      setTargetCloseDate('2027-02-15');
      setHiringManager(
        currentUser.role === 'Hiring Manager'
          ? currentUser.name
          : hiringManagers[0]?.name || ''
      );
      setDescription('');
    }
  }, [open, editingReq, currentUser.name, currentUser.role]);

  const handleSubmit = (targetStatus: 'Draft' | 'Pending Approval') => {
    const createdOn = editingReq?.createdOn || todayIso();
    const validationErrors = validateRequisition({
      jobTitle,
      department,
      location,
      openings,
      targetCloseDate,
      hiringManager,
      createdOn,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const res = saveRequisition(
      {
        reqId: editingReq?.reqId,
        createdOn,
        jobTitle: jobTitle.trim(),
        department,
        location: location.trim(),
        openings: Number(openings),
        targetCloseDate,
        hiringManager,
        description: description.trim(),
      },
      targetStatus
    );
    if (res.ok && res.id) {
      onClose();
      onSaved?.(res.id);
    }
  };

  return (
    <Modal
      open={open}
      title={
        editingReq
          ? `Edit Requisition — ${editingReq.reqId}`
          : 'New Job Requisition'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="req-job-title"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Job title *
            </label>
            <input
              id="req-job-title"
              type="text"
              value={jobTitle}
              onChange={(e) => {
                setJobTitle(e.target.value);
                setErrors((prev) => ({ ...prev, jobTitle: '' }));
              }}
              placeholder="e.g., Senior Financial Analyst"
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.jobTitle && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.jobTitle}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-department"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Department *
            </label>
            <select
              id="req-department"
              value={department}
              onChange={(e) => setDepartment(e.target.value as Department)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {errors.department && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.department}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-location"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Location *
            </label>
            <input
              id="req-location"
              type="text"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setErrors((prev) => ({ ...prev, location: '' }));
              }}
              placeholder="e.g., Bengaluru"
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.location && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.location}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-openings"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Openings *
            </label>
            <input
              id="req-openings"
              type="number"
              min={1}
              step={1}
              value={openings}
              onChange={(e) => {
                setOpenings(e.target.value);
                setErrors((prev) => ({ ...prev, openings: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.openings && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.openings}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-target-close"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Target close date
            </label>
            <input
              id="req-target-close"
              type="date"
              value={targetCloseDate}
              onChange={(e) => {
                setTargetCloseDate(e.target.value);
                setErrors((prev) => ({ ...prev, targetCloseDate: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.targetCloseDate && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.targetCloseDate}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="req-hiring-manager"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Hiring manager *
            </label>
            <select
              id="req-hiring-manager"
              value={hiringManager}
              disabled={currentUser.role === 'Hiring Manager'}
              onChange={(e) => {
                setHiringManager(e.target.value);
                setErrors((prev) => ({ ...prev, hiringManager: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white disabled:bg-slate-100 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              {hiringManagers.map((hm) => (
                <option key={hm.userId} value={hm.name}>
                  {hm.name}
                </option>
              ))}
            </select>
            {errors.hiringManager && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.hiringManager}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="req-description"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Role summary
            </label>
            <textarea
              id="req-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key responsibilities and candidate profile..."
              className="w-full rounded-md border border-[#D8DDE6] px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#D8DDE6] flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('Draft')}
            className="px-4 py-2 text-sm font-medium text-[#1F3A5F] bg-white border border-[#1F3A5F] rounded-md hover:bg-[#1F3A5F]/5"
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('Pending Approval')}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49]"
          >
            Submit for Approval
          </button>
        </div>
      </div>
    </Modal>
  );
};
