import { useState } from 'react';
import toast from 'react-hot-toast';
import { Flag } from 'lucide-react';
import { Modal, Button, Select, Textarea } from './ui.jsx';
import { reportService } from '../services/reportService.js';
import { getErrorMessage } from '../services/api.js';

const REASONS = [
  { value: 'spam', label: 'Spam or misleading' },
  { value: 'harassment', label: 'Harassment or bullying' },
  { value: 'hate', label: 'Hate speech' },
  { value: 'misinformation', label: 'False information' },
  { value: 'nudity', label: 'Nudity or sensitive content' },
  { value: 'other', label: 'Something else' },
];

export const ReportModal = ({ open, onClose, postId, commentId }) => {
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      await reportService.create({ postId, commentId, reason, details });
      toast.success('Report submitted. Thank you!');
      setDetails('');
      setReason('spam');
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Report content"
      description="Your report is anonymous and reviewed by our moderators."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={loading} onClick={submit}>
            <Flag className="h-4 w-4" /> Submit report
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="label">Reason</label>
          <Select value={reason} onChange={(event) => setReason(event.target.value)}>
            {REASONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <Textarea
          label="Additional details (optional)"
          maxLength={500}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="Tell us more about why this content should be reviewed…"
        />
      </div>
    </Modal>
  );
};

export default ReportModal;
