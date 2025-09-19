const formatResponse = (statusCode, statusType, statusDesc, data = [], pagination = null) => {
  let response = {
    responseStatusList: {
      statusList: [
        {
          statusCode,
          statusType,
          statusDesc,
        },
      ],
    },
    data,
  };

  if (pagination) {
    response.pagination = pagination;
  }

  return response;
};

module.exports = formatResponse;