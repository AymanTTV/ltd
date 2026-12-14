// src/components/finance/ManageContributionsModal.tsx

import React, { useEffect, useState } from 'react';
import Modal from '../ui/Modal'; 
import FormField from '../ui/FormField'; 
import toast from 'react-hot-toast';
import contributionChargeService from '../../services/contributionCharge.service'; 
import { Trash2, Edit2, Check, X, Plus } from 'lucide-react'; 

interface ContributionItem {
  id: string;
  name: string;
}

interface ManageContributionsModalProps {
  onClose: () => void;
  onContributionsUpdated?: () => void; 
}

const ManageContributionsModal: React.FC<ManageContributionsModalProps> = ({ onClose, onContributionsUpdated }) => {
  const [contributions, setContributions] = useState<ContributionItem[]>([]);
  const [newContribution, setNewContribution] = useState('');
  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const fetchContributions = async () => {
    setLoading(true);
    try {
      const fetched = await contributionChargeService.getAll();
      const items: ContributionItem[] = fetched.map(c => ({ id: c.id, name: c.name }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      setContributions(items);
    } catch (err) {
      console.error('Error fetching contributions:', err);
      toast.error('Failed to load contributions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContributions();
  }, []); 

  const handleAdd = async () => {
    const trimmed = newContribution.trim();
    if (!trimmed) {
      toast.error('Contribution name cannot be empty');
      return;
    }
    if (contributions.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('That contribution already exists');
      return;
    }

    setLoading(true);
    try {
      const added = await contributionChargeService.create({ name: trimmed });
      setContributions((prev) => {
        const updated = [...prev, added];
        updated.sort((a, b) => a.name.localeCompare(b.name));
        return updated;
      });
      setNewContribution('');
      toast.success(`Added contribution "${trimmed}"`);
      onContributionsUpdated?.(); 
    } catch (err) {
      console.error('Error adding contribution:', err);
      toast.error('Failed to add contribution');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"? This cannot be undone.`)) {
        return;
    }

    setLoading(true);
    try {
      await contributionChargeService.delete(id);
      setContributions((prev) => prev.filter((c) => c.id !== id));
      toast.success(`Deleted contribution "${name}"`);
      if (editingId === id) {
        setEditingId(null);
        setEditingName('');
      }
      onContributionsUpdated?.(); 
    } catch (err) {
      console.error('Error deleting contribution:', err);
      toast.error('Failed to delete contribution');
    } finally {
      setLoading(false);
    }
  };

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditingName(currentName);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;

    const trimmed = editingName.trim();
    if (!trimmed) {
      toast.error('Contribution name cannot be empty');
      return;
    }
    if (contributions.some((c) => c.id !== editingId && c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('Another contribution with that name already exists');
      return;
    }

    setLoading(true);
    try {
      await contributionChargeService.update(editingId, { name: trimmed });
      setContributions((prev) => {
        const updated = prev.map((c) => c.id === editingId ? { ...c, name: trimmed } : c);
        updated.sort((a, b) => a.name.localeCompare(b.name));
        return updated;
      });
      toast.success(`Renamed to "${trimmed}"`);
      setEditingId(null);
      setEditingName('');
      onContributionsUpdated?.(); 
    } catch (err) {
      console.error('Error updating contribution:', err);
      toast.error('Failed to update contribution');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="space-y-4">
        <h2 className="text-lg font-bold">Add New Contribution</h2>
        <form onSubmit={(e) => { e.preventDefault(); handleAdd(); }} className="flex space-x-2">
          <FormField
            type="text"
            value={newContribution}
            onChange={(e) => setNewContribution(e.target.value)}
            placeholder="Enter new contribution name"
            disabled={loading}
            className="flex-grow"
          />
          <button
            type="submit"
            disabled={loading || !newContribution.trim()}
            className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-700 disabled:bg-gray-400 flex items-center"
          >
            <Plus className="w-5 h-5 mr-1" /> Add
          </button>
        </form>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold">Existing Contributions</h2>
        {loading ? (
          <div className="text-gray-500">Loading contributions...</div>
        ) : contributions.length === 0 ? (
          <div className="text-gray-500">No contributions yet.</div>
        ) : (
          <ul className="max-h-60 overflow-y-auto border rounded-md p-2 bg-gray-50">
            {contributions.map((cat) => {
              const isEditing = editingId === cat.id;
              return (
                <li key={cat.id} className="py-2 px-3 flex items-center justify-between bg-white rounded-md shadow-sm mb-2 last:mb-0">
                  {isEditing ? (
                    <div className="flex-1 flex items-center space-x-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 form-input rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-primary sm:text-sm"
                        disabled={loading}
                      />
                      <button onClick={handleSaveEdit} disabled={loading} title="Save" className="p-1 text-green-600 hover:text-green-800 disabled:opacity-50">
                        <Check className="h-5 w-5" />
                      </button>
                      <button onClick={handleCancelEdit} disabled={loading} title="Cancel" className="p-1 text-gray-500 hover:text-gray-700 disabled:opacity-50">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span>{cat.name}</span>
                      <div className="flex items-center space-x-2">
                        <button onClick={() => handleStartEdit(cat.id, cat.name)} disabled={loading} title="Edit" className="p-1 text-blue-600 hover:text-blue-800 disabled:opacity-50">
                          <Edit2 className="h-5 w-5" />
                        </button>
                        <button onClick={() => handleDelete(cat.id, cat.name)} disabled={loading} title="Delete" className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50">
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex justify-end pt-4 border-t">
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
          Close
        </button>
      </div>
    </div>
  );
};

export default ManageContributionsModal;