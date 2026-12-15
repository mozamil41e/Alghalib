const DEFAULT_SUCCESS_MESSAGE = 'تمت العملية بنجاح';

export const sendSuccess = (res, data, message = null, meta = null) => {
  const body = {
    success: true,
    message: message || DEFAULT_SUCCESS_MESSAGE,
    data,
  };
  if (meta) body.meta = meta;
  return res.status(200).json(body);
};

export const sendCreated = (res, data, message = null, meta = null) => {
  const body = {
    success: true,
    message: message || 'تم الإنشاء بنجاح',
    data,
  };
  if (meta) body.meta = meta;
  return res.status(201).json(body);
};

export const sendNoContent = res => res.status(204).send();
