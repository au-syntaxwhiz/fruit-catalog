type Props = { message: string };

const Toast: React.FC<Props> = ({ message }) => (
  <div className="toast">{message}</div>
);

export default Toast;
