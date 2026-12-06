<?php
class ControllerExtensionThemeLinia extends Controller {
	private $error = array();

	public function index() {
		$this->load->language('extension/theme/linia');

		$this->document->setTitle($this->language->get('heading_title'));

		$this->load->model('setting/setting');

		$store_id = isset($this->request->get['store_id']) ? (int)$this->request->get['store_id'] : 0;

		if (($this->request->server['REQUEST_METHOD'] == 'POST') && $this->validate()) {
			$this->model_setting_setting->editSetting('theme_linia', $this->request->post, $store_id);

			$this->session->data['success'] = $this->language->get('text_success');

			$this->response->redirect($this->url->link('marketplace/extension', 'user_token=' . $this->session->data['user_token'] . '&type=theme', true));
		}

		$data['error_warning'] = isset($this->error['warning']) ? $this->error['warning'] : '';
		$data['error_product_limit'] = isset($this->error['product_limit']) ? $this->error['product_limit'] : '';
		$data['error_product_description_length'] = isset($this->error['product_description_length']) ? $this->error['product_description_length'] : '';

		$data['breadcrumbs'] = array();

		$data['breadcrumbs'][] = array(
			'text' => $this->language->get('text_home'),
			'href' => $this->url->link('common/dashboard', 'user_token=' . $this->session->data['user_token'], true)
		);

		$data['breadcrumbs'][] = array(
			'text' => $this->language->get('text_extension'),
			'href' => $this->url->link('marketplace/extension', 'user_token=' . $this->session->data['user_token'] . '&type=theme', true)
		);

		$data['breadcrumbs'][] = array(
			'text' => $this->language->get('heading_title'),
			'href' => $this->url->link('extension/theme/linia', 'user_token=' . $this->session->data['user_token'] . '&store_id=' . $store_id, true)
		);

		$data['action'] = $this->url->link('extension/theme/linia', 'user_token=' . $this->session->data['user_token'] . '&store_id=' . $store_id, true);
		$data['cancel'] = $this->url->link('marketplace/extension', 'user_token=' . $this->session->data['user_token'] . '&type=theme', true);

		if (isset($this->request->get['store_id']) && ($this->request->server['REQUEST_METHOD'] != 'POST')) {
			$setting_info = $this->model_setting_setting->getSetting('theme_linia', $store_id);
		} else {
			$setting_info = array();
		}

		$defaults = $this->defaults();

		$data['theme_linia_status'] = $this->value('theme_linia_status', $setting_info, $defaults['theme_linia_status']);
		$data['theme_linia_product_limit'] = $this->value('theme_linia_product_limit', $setting_info, $defaults['theme_linia_product_limit']);
		$data['theme_linia_product_description_length'] = $this->value('theme_linia_product_description_length', $setting_info, $defaults['theme_linia_product_description_length']);

		$data['images'] = array();

		foreach ($this->imageSizes() as $code => $size) {
			$width_key = 'theme_linia_image_' . $code . '_width';
			$height_key = 'theme_linia_image_' . $code . '_height';

			$data['images'][] = array(
				'code'   => $code,
				'label'  => $this->language->get('entry_image_' . $code),
				'width'  => $this->value($width_key, $setting_info, $size[0]),
				'height' => $this->value($height_key, $setting_info, $size[1]),
				'error'  => isset($this->error['image_' . $code]) ? $this->error['image_' . $code] : ''
			);
		}

		$data['header'] = $this->load->controller('common/header');
		$data['column_left'] = $this->load->controller('common/column_left');
		$data['footer'] = $this->load->controller('common/footer');

		$this->response->setOutput($this->load->view('extension/theme/linia', $data));
	}

	public function install() {
		$this->load->model('setting/setting');

		$store_id = 0;
		$existing = $this->model_setting_setting->getSetting('theme_linia', $store_id);

		if (!$existing) {
			$this->model_setting_setting->editSetting('theme_linia', $this->defaults(), $store_id);
		}

		$this->model_setting_setting->editSettingValue('config', 'config_theme', 'linia', $store_id);
	}

	protected function validate() {
		if (!$this->user->hasPermission('modify', 'extension/theme/linia')) {
			$this->error['warning'] = $this->language->get('error_permission');
		}

		if (empty($this->request->post['theme_linia_product_limit'])) {
			$this->error['product_limit'] = $this->language->get('error_limit');
		}

		if (empty($this->request->post['theme_linia_product_description_length'])) {
			$this->error['product_description_length'] = $this->language->get('error_limit');
		}

		foreach ($this->imageSizes() as $code => $size) {
			$width = isset($this->request->post['theme_linia_image_' . $code . '_width']) ? $this->request->post['theme_linia_image_' . $code . '_width'] : '';
			$height = isset($this->request->post['theme_linia_image_' . $code . '_height']) ? $this->request->post['theme_linia_image_' . $code . '_height'] : '';

			if ($width === '' || $height === '') {
				$this->error['image_' . $code] = $this->language->get('error_image_' . $code);
			}
		}

		return !$this->error;
	}

	private function value($key, $setting_info, $default) {
		if (isset($this->request->post[$key])) {
			return $this->request->post[$key];
		}

		if (isset($setting_info[$key])) {
			return $setting_info[$key];
		}

		return $default;
	}

	private function imageSizes() {
		return array(
			'category'     => array(80, 80),
			'manufacturer' => array(80, 80),
			'thumb'        => array(228, 228),
			'popup'        => array(500, 500),
			'product'      => array(228, 228),
			'additional'   => array(74, 74),
			'related'      => array(80, 80),
			'compare'      => array(90, 90),
			'wishlist'     => array(47, 47),
			'cart'         => array(47, 47),
			'location'     => array(268, 50)
		);
	}

	private function defaults() {
		$defaults = array(
			'theme_linia_status' => 1,
			'theme_linia_product_limit' => 15,
			'theme_linia_product_description_length' => 100
		);

		foreach ($this->imageSizes() as $code => $size) {
			$defaults['theme_linia_image_' . $code . '_width'] = $size[0];
			$defaults['theme_linia_image_' . $code . '_height'] = $size[1];
		}

		return $defaults;
	}
}
