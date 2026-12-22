import { useAuth } from '../../hooks/useAuth';
import { aiService } from '../../services/aiService';
import { RoleAssistantWidget } from './RoleAssistantWidget';

const CUSTOMER_PROMPTS = [
  'Track my latest order',
  'Show my payment history',
  'Find pizza under ₹400',
  'Show available restaurants',
];

export function CustomerAssistantWidget() {
  const { isAuthenticated, session } = useAuth();

  if (!isAuthenticated || session?.role !== 'CUSTOMER') {
    return null;
  }

  return (
    <RoleAssistantWidget
      title="SwipeBite AI"
      subtitle="MCP-powered order & food assistant"
      welcomeMessage="Hi! I am your SwipeBite AI Assistant. Ask me to track your order, check payment status, or discover food & restaurants."
      quickPrompts={CUSTOMER_PROMPTS}
      accentBgClass="bg-brand-500 hover:bg-brand-600"
      onSend={aiService.sendCustomerMessage}
    />
  );
}
